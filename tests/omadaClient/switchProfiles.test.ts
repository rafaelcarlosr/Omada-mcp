import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { expandVlanList, SwitchProfileOperations } from '../../src/omadaClient/switchProfiles.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/04.3-site-network-setting-network.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;
const profile = {
    name: 'p',
    poe: 2,
    dot1x: 2,
    portIsolationEnable: false,
    lldpMedEnable: true,
    bandWidthCtrlType: 0,
    spanningTreeEnable: true,
    loopbackDetectEnable: false,
    untagNetworkIds: [],
};
const vlans = { name: 'v', vlans: '200,300-301', igmpSnoopEnable: false };

type Ops = InstanceType<typeof SwitchProfileOperations>;
const cases: { method: keyof Ops; args: unknown[]; http: string; route: string; version: string; data?: unknown; params?: unknown }[] = [
    { method: 'listSwitchProfiles', args: [1, 10], http: 'GET', route: '/lan-profiles', version: 'v2', params: { page: 1, pageSize: 10 } },
    { method: 'createSwitchProfile', args: [profile], http: 'POST', route: '/lan-profiles', version: 'v2', data: profile },
    { method: 'updateSwitchProfile', args: ['p1', profile], http: 'PATCH', route: '/lan-profiles/p1', version: 'v2', data: profile },
    { method: 'deleteSwitchProfile', args: ['p1'], http: 'DELETE', route: '/lan-profiles/p1', version: 'v2' },
    { method: 'createVlanNetworks', args: [vlans], http: 'POST', route: '/lan-vlans', version: 'v1', data: vlans },
    {
        method: 'setNetworkIsolation',
        args: [['n1'], true],
        http: 'POST',
        route: '/lan-networks/batch-isolate',
        version: 'v2',
        data: { ids: ['n1'], isolation: true, selectAll: false },
    },
    {
        method: 'listNetworkSwitches',
        args: [{ networkIds: ['n1'], page: 1, pageSize: 10, searchKey: 'sw' }],
        http: 'POST',
        route: '/networks/switches',
        version: 'v1',
        data: { currentPage: 1, currentPageSize: 10, lanNetworkIds: ['n1'], searchKey: 'sw' },
    },
    {
        method: 'listNativeNetworkSwitches',
        args: [{ page: 1, pageSize: 10, selectType: 'all' }],
        http: 'POST',
        route: '/lan-networks/es-native',
        version: 'v1',
        data: { page: 1, pageSize: 10, selectType: 'all' },
    },
];

describe('omadaClient/switchProfiles', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new SwitchProfileOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it.each(cases)('$method sends $http to $route', async ({ method, args, http, route, version, data, params }) => {
        const specRoute = `/openapi/${version}/{omadacId}/sites/{siteId}${route.replace('/p1', '/{profileId}')}`;
        expect(paths[specRoute]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's1', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            {
                url: `/openapi/${version}/cid/sites/s1${route}`,
                method: http,
                ...(data === undefined ? {} : { data }),
                ...(params === undefined ? {} : { params }),
            },
            true,
            { 'X-Request-ID': 'r1' }
        );
    });

    it('validates payloads before sending', async () => {
        const { untagNetworkIds: _omit, ...withoutUntag } = profile;
        await expect(operations.createSwitchProfile(withoutUntag as never)).rejects.toThrow('untagNetworkIds is required');
        await expect(operations.createVlanNetworks({ ...vlans, vlans: '1-3' })).rejects.toThrow('2-4094');
        await expect(operations.setNetworkIsolation([], true)).rejects.toThrow();
        await expect(operations.listNetworkSwitches({ networkIds: [], page: 1, pageSize: 10 })).rejects.toThrow('At least one network');
        await expect(operations.deleteSwitchProfile(' ')).rejects.toThrow('identifier');
        await expect(operations.listSwitchProfiles(0, 10)).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
    });

    it('expands VLAN lists', () => {
        expect(expandVlanList('300-301, 200, 200')).toEqual([200, 300, 301]);
        expect(() => expandVlanList('abc')).toThrow('not a VLAN');
        expect(() => expandVlanList('5-4')).toThrow('low to high');
        expect(() => expandVlanList('4095')).toThrow('2-4094');
        expect(() => expandVlanList('2-102')).toThrow('At most 100');
        expect(expandVlanList('2-101')).toHaveLength(100);
    });
});
