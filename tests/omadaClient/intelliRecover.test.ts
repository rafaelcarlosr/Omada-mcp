import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IntelliRecoverOperations } from '../../src/omadaClient/intelliRecover.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/18-intelli-recover.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;
const MAC = 'AA-BB-CC-DD-EE-01';
const page = { page: 1, pageSize: 10 };

type Ops = InstanceType<typeof IntelliRecoverOperations>;
const cases: { method: keyof Ops; args: unknown[]; http: string; route: string; data?: unknown; params?: unknown }[] = [
    { method: 'listMonitoredDevices', args: [1, 10], http: 'GET', route: '/monitor-device/grids', params: page },
    { method: 'listEligibleMonitorDevices', args: [1, 10], http: 'GET', route: '/monitor-device/eligible-device-grids', params: page },
    { method: 'listMonitoredClients', args: [1, 10], http: 'GET', route: '/monitor-client/grids', params: page },
    { method: 'listEligibleMonitorClients', args: [1, 10], http: 'GET', route: '/monitor-client/eligible-client-grids', params: page },
    {
        method: 'verifyMonitorDevice',
        args: [{ mac: MAC, deviceType: 3 }],
        http: 'POST',
        route: '/monitor-device/verify',
        data: { monitorDevice: { mac: MAC, deviceType: 3 } },
    },
    { method: 'verifyMonitorClient', args: [MAC], http: 'POST', route: '/monitor-client/verify', data: { monitorClient: { mac: MAC } } },
    {
        method: 'addMonitorDevices',
        args: [[{ mac: MAC, deviceType: 3 }]],
        http: 'POST',
        route: '/monitor-device/add',
        data: { addDeviceList: [{ mac: MAC, deviceType: 3 }] },
    },
    { method: 'addMonitorClients', args: [[MAC]], http: 'POST', route: '/monitor-client/add', data: { addClientList: [{ mac: MAC }] } },
    { method: 'deleteMonitorDevices', args: [[MAC]], http: 'DELETE', route: '/monitor-device/delete', data: { deleteMacs: [MAC] } },
    { method: 'deleteMonitorClients', args: [[MAC]], http: 'DELETE', route: '/monitor-client/delete', data: { deleteMacs: [MAC] } },
];

describe('omadaClient/intelliRecover', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new IntelliRecoverOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it.each(cases)('$method sends $http to $route', async ({ method, args, http, route, data, params }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's1', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            {
                url: `/openapi/v1/cid/sites/s1${route}`,
                method: http,
                ...(data === undefined ? {} : { data }),
                ...(params === undefined ? {} : { params }),
            },
            true,
            { 'X-Request-ID': 'r1' }
        );
    });

    it('validates MACs and paging before sending', async () => {
        await expect(operations.addMonitorClients([])).rejects.toThrow('At least one MAC');
        await expect(operations.deleteMonitorDevices(['nope'])).rejects.toThrow('valid MAC');
        await expect(operations.listMonitoredDevices(0, 10)).rejects.toThrow();
        await expect(operations.verifyMonitorDevice({ mac: MAC } as never)).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
    });
});
