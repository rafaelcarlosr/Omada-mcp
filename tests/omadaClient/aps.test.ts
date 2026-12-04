import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Route tests use pass-through parsers; generated schema behaviour is covered in requestSchemas.test.ts.
const parsed: unknown[] = [];
vi.mock('../../src/omadaClient/requestSchemas.js', () => {
    const passthrough = {
        parse: (value: unknown) => {
            parsed.push(value);
            return value;
        },
    };
    return new Proxy({}, { get: (_target, key) => (key === 'then' ? undefined : passthrough), has: () => true });
});

const { ApOperations } = await import('../../src/omadaClient/aps.js');

const spec: { paths: Record<string, Record<string, unknown>> } = {
    paths: Object.assign(
        {},
        ...['03-device', '15-insight'].map(
            (name) =>
                JSON.parse(readFileSync(new URL(`../../docs/openapi/${name}.json`, import.meta.url), 'utf8')).paths as Record<
                    string,
                    Record<string, unknown>
                >
        )
    ),
};
const body = { marker: true };

type Ops = InstanceType<typeof ApOperations>;

const cases: { method: keyof Ops; args: unknown[]; http: string; version: string; route: string; url: string; sendsBody: boolean }[] = [
    {
        method: 'getApAfcStatus',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/afc',
        url: '/aps/AA-BB-CC-DD-EE-02/afc',
        sendsBody: false,
    },
    {
        method: 'getApLanTraffic',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/lan-traffic-info',
        url: '/aps/AA-BB-CC-DD-EE-02/lan-traffic-info',
        sendsBody: false,
    },
    {
        method: 'getApInterferenceDetectionStatus',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/full-channel-detect/status',
        url: '/aps/AA-BB-CC-DD-EE-02/full-channel-detect/status',
        sendsBody: false,
    },
    {
        method: 'getApL3Access',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/l3access',
        url: '/aps/AA-BB-CC-DD-EE-02/l3access',
        sendsBody: false,
    },
    {
        method: 'getApLagConfig',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/lag',
        url: '/aps/AA-BB-CC-DD-EE-02/lag',
        sendsBody: false,
    },
    {
        method: 'getApManagementWlan',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/management-wlan',
        url: '/aps/AA-BB-CC-DD-EE-02/management-wlan',
        sendsBody: false,
    },
    {
        method: 'getApSsidOverrides',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v2',
        route: '/aps/{apMac}/override',
        url: '/aps/AA-BB-CC-DD-EE-02/override',
        sendsBody: false,
    },
    {
        method: 'setApSsidOverrides',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'PATCH',
        version: 'v2',
        route: '/aps/{apMac}/override',
        url: '/aps/AA-BB-CC-DD-EE-02/override',
        sendsBody: true,
    },
    {
        method: 'getApRfScanResult',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v2',
        route: '/aps/{apMac}/rf-scan-result',
        url: '/aps/AA-BB-CC-DD-EE-02/rf-scan-result',
        sendsBody: false,
    },
    {
        method: 'startApRfScan',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'POST',
        version: 'v2',
        route: '/aps/{apMac}/start-rf-scan',
        url: '/aps/AA-BB-CC-DD-EE-02/start-rf-scan',
        sendsBody: true,
    },
    { method: 'listLockToApAps', args: [], http: 'GET', version: 'v2', route: '/lockToAp/aps', url: '/lockToAp/aps', sendsBody: false },
    {
        method: 'getApVlanSettings',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v2',
        route: '/aps/{apMac}/vlan',
        url: '/aps/AA-BB-CC-DD-EE-02/vlan',
        sendsBody: false,
    },
    {
        method: 'setApVlanSettings',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'PUT',
        version: 'v2',
        route: '/aps/{apMac}/vlan',
        url: '/aps/AA-BB-CC-DD-EE-02/vlan',
        sendsBody: true,
    },
    {
        method: 'setApLagConfig',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'PUT',
        version: 'v1',
        route: '/aps/{apMac}/lag',
        url: '/aps/AA-BB-CC-DD-EE-02/lag',
        sendsBody: true,
    },
    {
        method: 'getApAntennaSetting',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/ant-switch',
        url: '/aps/AA-BB-CC-DD-EE-02/ant-switch',
        sendsBody: false,
    },
    {
        method: 'setApAntennaSetting',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'PUT',
        version: 'v1',
        route: '/aps/{apMac}/ant-switch',
        url: '/aps/AA-BB-CC-DD-EE-02/ant-switch',
        sendsBody: true,
    },
    {
        method: 'setApManagementWlan',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'PUT',
        version: 'v1',
        route: '/aps/{apMac}/management-wlan',
        url: '/aps/AA-BB-CC-DD-EE-02/management-wlan',
        sendsBody: true,
    },
    {
        method: 'setApUplinkConfig',
        args: ['AA-BB-CC-DD-EE-02', body],
        http: 'PUT',
        version: 'v1',
        route: '/aps/{apMac}/uplink-config',
        url: '/aps/AA-BB-CC-DD-EE-02/uplink-config',
        sendsBody: true,
    },
    {
        method: 'getApBridgeInfo',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/p2pInfo',
        url: '/aps/AA-BB-CC-DD-EE-02/p2pInfo',
        sendsBody: false,
    },
    {
        method: 'getApPairingWindowResult',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'GET',
        version: 'v1',
        route: '/aps/{apMac}/paring-window-result',
        url: '/aps/AA-BB-CC-DD-EE-02/paring-window-result',
        sendsBody: false,
    },
    {
        method: 'startApPairingWindow',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'POST',
        version: 'v1',
        route: '/aps/{apMac}/start-paring-window',
        url: '/aps/AA-BB-CC-DD-EE-02/start-paring-window',
        sendsBody: false,
    },
    {
        method: 'stopApPairingWindow',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'POST',
        version: 'v1',
        route: '/aps/{apMac}/stop-paring-window',
        url: '/aps/AA-BB-CC-DD-EE-02/stop-paring-window',
        sendsBody: false,
    },
    {
        method: 'updateApGpsLocation',
        args: ['AA-BB-CC-DD-EE-02'],
        http: 'POST',
        version: 'v1',
        route: '/aps/{apMac}/location-gps',
        url: '/aps/AA-BB-CC-DD-EE-02/location-gps',
        sendsBody: false,
    },
];

describe('omadaClient/aps', () => {
    const request = { request: vi.fn(), fetchPaginated: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        parsed.length = 0;
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'x' }]);
        operations = new ApOperations(request as never, site as never, buildPath);
    });

    it.each(cases)('$method sends $http to the documented route', async ({ method, args, http, version, route, url, sendsBody }) => {
        expect(spec.paths[`/openapi/${version}/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 'site-9', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        const expectedUrl = `/openapi/${version}/cid/sites/site-9${url}`;
        expect(request.request).toHaveBeenCalledWith(
            sendsBody ? { method: http, url: expectedUrl, data: body } : { method: http, url: expectedUrl },
            true,
            {
                'X-Request-ID': 'r1',
            }
        );
        if (sendsBody) expect(parsed).toContain(body);
    });

    it('reads every page of the AP port VLANs', async () => {
        expect(spec.paths['/openapi/v1/{omadacId}/sites/{siteId}/aps/{apMac}/port-vlans']?.get).toBeTruthy();
        await expect(operations.listApPortVlans('AA-BB-CC-DD-EE-02')).resolves.toEqual([{ id: 'x' }]);
        expect(request.fetchPaginated).toHaveBeenCalledWith('/openapi/v1/cid/sites/site-1/aps/AA-BB-CC-DD-EE-02/port-vlans', {}, undefined);
    });

    it.each([
        ['setApsVlanSettings', 'PUT', 'v2', '/aps/vlan', 'apMacList'],
        ['setApsLagConfig', 'PUT', 'v1', '/aps/lag', 'apMacList'],
        ['setApsPortConfig', 'POST', 'v1', '/aps/ports/config', 'apMacList'],
        ['moveApsToSite', 'POST', 'v1', '/aps/site-move', 'apMacs'],
    ] as const)('%s checks its MAC list and sends %s %s', async (method, http, version, route, key) => {
        expect(spec.paths[`/openapi/${version}/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        const payload = { [key]: ['AA-BB-CC-DD-EE-02'], marker: true };
        await expect(fn.call(operations, payload)).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            { method: http, url: `/openapi/${version}/cid/sites/site-1${route}`, data: payload },
            true,
            undefined
        );
        await expect(fn.call(operations, { [key]: [] })).rejects.toThrow('At least one AP MAC is required.');
        await expect(fn.call(operations, { [key]: ['bad'] })).rejects.toThrow('A valid MAC address is required.');
    });

    it('builds the bodies of the bridge role change, speed test and channel info', async () => {
        for (const route of ['/aps/change-role', '/aps/{apMac}/start-speed-test', '/aps/channel-info']) {
            expect(spec.paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.post).toBeTruthy();
        }
        await operations.changeApBridgeRole('AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02');
        expect(request.request).toHaveBeenLastCalledWith(
            {
                method: 'POST',
                url: '/openapi/v1/cid/sites/site-1/aps/change-role',
                data: { mainMac: 'AA-BB-CC-DD-EE-01', clientMac: 'AA-BB-CC-DD-EE-02' },
            },
            true,
            undefined
        );
        await operations.startApSpeedTest('AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02', 's2');
        expect(request.request).toHaveBeenLastCalledWith(
            { method: 'POST', url: '/openapi/v1/cid/sites/s2/aps/AA-BB-CC-DD-EE-01/start-speed-test', data: { childMac: 'AA-BB-CC-DD-EE-02' } },
            true,
            undefined
        );
        await operations.getApsChannelInfo(['AA-BB-CC-DD-EE-01']);
        expect(request.request).toHaveBeenLastCalledWith(
            { method: 'POST', url: '/openapi/v1/cid/sites/site-1/aps/channel-info', data: { macList: ['AA-BB-CC-DD-EE-01'] } },
            true,
            undefined
        );
        await expect(operations.changeApBridgeRole('AA-BB-CC-DD-EE-01', 'bad')).rejects.toThrow('A valid MAC address is required.');
        await expect(operations.getApsChannelInfo([])).rejects.toThrow('At least one AP MAC is required.');
    });

    it('reads every page of the mesh candidate parents', async () => {
        expect(spec.paths['/openapi/v1/{omadacId}/sites/{siteId}/aps/{apMac}/grid/mesh/candiParents']?.get).toBeTruthy();
        await expect(operations.listApMeshCandidateParents('AA-BB-CC-DD-EE-02')).resolves.toEqual([{ id: 'x' }]);
        expect(request.fetchPaginated).toHaveBeenCalledWith(
            '/openapi/v1/cid/sites/site-1/aps/AA-BB-CC-DD-EE-02/grid/mesh/candiParents',
            {},
            undefined
        );
    });

    it('rejects malformed MACs before sending', async () => {
        await expect(operations.getApAfcStatus('nope')).rejects.toThrow('A valid MAC address is required.');
        expect(request.request).not.toHaveBeenCalled();
    });
});
