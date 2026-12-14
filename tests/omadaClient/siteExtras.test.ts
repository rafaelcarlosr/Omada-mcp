import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteExtraOperations } from '../../src/omadaClient/siteExtras.js';

const spec = (file: string): Record<string, Record<string, unknown>> =>
    (JSON.parse(readFileSync(new URL(`../../docs/openapi/${file}`, import.meta.url), 'utf8')) as { paths: Record<string, Record<string, unknown>> })
        .paths;
const paths = {
    ...spec('04.7-site-network-setting-transmission.json'),
    ...spec('05-site-device-config.json'),
    ...spec('04.3-site-network-setting-network.json'),
    ...spec('04.4-site-network-setting-profiles.json'),
};
const rule = { enable: false, ipVersion: 0, localIp: 'g1', remoteIp: 'g1', dscp: 'any', serviceType: 'BI-ST-HTTP', classType: 2 };
const tags = { tagConfigList: [{ classType: 1, enable: true, dscp: '46' }] };

type Ops = InstanceType<typeof SiteExtraOperations>;
const cases: { method: keyof Ops; args: unknown[]; http: string; route: string; spec?: string; data?: unknown }[] = [
    { method: 'createGatewayQosClassRule', args: [rule], http: 'POST', route: '/qos/gateway/class-rules', data: rule },
    {
        method: 'updateGatewayQosClassRule',
        args: ['r1', rule],
        http: 'PUT',
        route: '/qos/gateway/class-rules/r1',
        spec: '/qos/gateway/class-rules/{id}',
        data: rule,
    },
    {
        method: 'deleteGatewayQosClassRule',
        args: ['r1'],
        http: 'DELETE',
        route: '/qos/gateway/class-rules/r1',
        spec: '/qos/gateway/class-rules/{id}',
    },
    { method: 'updateTagOutboundTraffic', args: [tags], http: 'PUT', route: '/qos/gateway/tag-outbound-traffic', data: tags },
    { method: 'getIotAgingTime', args: [], http: 'GET', route: '/setting/iot/aging-time' },
    {
        method: 'setIotAgingTime',
        args: [{ agingTime: 2, format: 1 }],
        http: 'PUT',
        route: '/setting/iot/aging-time',
        data: { agingTime: 2, format: 1 },
    },
    { method: 'countWlanGroups', args: [], http: 'GET', route: '/wireless-network/cmd/countWlans' },
    { method: 'listAllCertProfiles', args: [], http: 'GET', route: '/setting/profiles/all-cert-profiles' },
];

describe('omadaClient/siteExtras', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new SiteExtraOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it.each(cases)('$method sends $http to $route', async ({ method, args, http, route, spec: specRoute, data }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${specRoute ?? route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's1', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            { url: `/openapi/v1/cid/sites/s1${route}`, method: http, ...(data === undefined ? {} : { data }) },
            true,
            { 'X-Request-ID': 'r1' }
        );
    });

    it('validates payloads before sending', async () => {
        await expect(operations.createGatewayQosClassRule({ ...rule, dscp: '7' })).rejects.toThrow('dscp must be one of');
        await expect(operations.createGatewayQosClassRule({ ...rule, classType: 0 })).rejects.toThrow();
        await expect(operations.updateTagOutboundTraffic({ tagConfigList: [] })).rejects.toThrow('empty list');
        await expect(operations.updateTagOutboundTraffic({ tagConfigList: [...tags.tagConfigList, ...tags.tagConfigList] })).rejects.toThrow('once');
        await expect(operations.updateTagOutboundTraffic({ tagConfigList: [{ classType: 4, enable: true, dscp: '8' }] })).rejects.toThrow('0-3');
        await expect(operations.updateTagOutboundTraffic({ tagConfigList: [{ classType: 1, enable: true, dscp: 'any' }] })).rejects.toThrow('dscp');
        await expect(operations.setIotAgingTime({ agingTime: 25, format: 2 })).rejects.toThrow('1-24');
        await expect(operations.deleteGatewayQosClassRule(' ')).rejects.toThrow('identifier');
        expect(request.request).not.toHaveBeenCalled();
    });
});
