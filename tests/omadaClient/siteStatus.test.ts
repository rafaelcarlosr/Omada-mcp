import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteStatusOperations } from '../../src/omadaClient/siteStatus.js';

const paths: Record<string, Record<string, unknown>> = Object.assign(
    {},
    ...['04.2-site-network-setting-general', '04.3-site-network-setting-network', '04.8-site-network-setting-vpn', '05-site-device-config'].map(
        (name) => JSON.parse(readFileSync(new URL(`../../docs/openapi/${name}.json`, import.meta.url), 'utf8')).paths
    )
);

type Ops = InstanceType<typeof SiteStatusOperations>;
const cases: { method: keyof Ops; args: unknown[]; route: string; params?: unknown }[] = [
    { method: 'getExperienceIndex', args: [], route: '/experienceIndex' },
    { method: 'getSiteSettingUsage', args: [], route: '/setting/exist' },
    { method: 'getSwitchSupport', args: [], route: '/switch-support' },
    { method: 'getSite6gApExists', args: [], route: '/wireless-network/multi-band-6g/exist' },
    { method: 'listPoePorts', args: [], route: '/poe-ports' },
    { method: 'listRemoteSites', args: [], route: '/remoteSites' },
    { method: 'listAvailableVirtualWans', args: [], route: '/setting/available-virtual-wans' },
    { method: 'getDisasterMode', args: [], route: '/setting/disaster' },
    { method: 'getAvailableWanPorts', args: [4], route: '/setting/wan-ports', params: { function: 4 } },
    {
        method: 'listIotTransmitPower',
        args: [{ page: 1, pageSize: 10, searchKey: 'ap' }],
        route: '/setting/iot/radio/transmit-power',
        params: { page: 1, pageSize: 10, searchKey: 'ap' },
    },
];

describe('omadaClient/siteStatus', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new SiteStatusOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it.each(cases)('$method reads $route', async ({ method, args, route, params }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.get).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's1', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            { url: `/openapi/v1/cid/sites/s1${route}`, method: 'GET', ...(params === undefined ? {} : { params }) },
            true,
            { 'X-Request-ID': 'r1' }
        );
    });

    it('validates query values before sending', async () => {
        await expect(operations.getAvailableWanPorts(16)).rejects.toThrow();
        await expect(operations.listIotTransmitPower({ page: 0, pageSize: 10 })).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
    });
});
