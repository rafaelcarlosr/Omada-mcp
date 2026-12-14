import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SwitchRoutingOperations, switchStaticRoutePayloadSchema, switchVrfUpdatePayloadSchema } from '../../src/omadaClient/switchRouting.js';

const paths: Record<string, Record<string, unknown>> = {};
for (const file of ['03-device', '15-insight']) {
    const spec = JSON.parse(readFileSync(new URL(`../../docs/openapi/${file}.json`, import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    };
    Object.assign(paths, spec.paths);
}

type Ops = InstanceType<typeof SwitchRoutingOperations>;
const SW = 'AA-BB-CC-DD-EE-01';
const route = { ipVersion: 0 as const, status: false, destinations: ['198.51.100.0/24'], nextHopIp: '192.0.2.1', distance: 200 };

const sends: { method: keyof Ops; args: unknown[]; http: string; route: string; url: string; body?: unknown; params?: unknown }[] = [
    { method: 'getSwitchSdmUsage', args: [SW], http: 'GET', route: '/switches/{switchMac}/sdm-used', url: `/switches/${SW}/sdm-used` },
    { method: 'getSwitchL3SdmTemplate', args: [SW], http: 'GET', route: '/switches/{switchMac}/l3-sdm-used', url: `/switches/${SW}/l3-sdm-used` },
    {
        method: 'getSwitchRpvstInstances',
        args: [SW],
        http: 'GET',
        route: '/switches/{switchMac}/rpvst-instances',
        url: `/switches/${SW}/rpvst-instances`,
    },
    {
        method: 'getSwitchesRpvstInstances',
        args: [[SW]],
        http: 'POST',
        route: '/switches/rpvst-instances',
        url: '/switches/rpvst-instances',
        body: [SW],
    },
    {
        method: 'getSwitchStpInstanceDetail',
        args: [SW, { stp: 4, vlan: 1 }],
        http: 'POST',
        route: '/switches/{switchMac}/stp/instance-detail',
        url: `/switches/${SW}/stp/instance-detail`,
        body: { stp: 4, vlan: 1 },
    },
    {
        method: 'createSwitchStaticRoute',
        args: [SW, route],
        http: 'POST',
        route: '/switches/{switchMac}/staticRoutings',
        url: `/switches/${SW}/staticRoutings`,
        body: route,
    },
    {
        method: 'updateSwitchStaticRoute',
        args: [SW, 'r1', route],
        http: 'PUT',
        route: '/switches/{switchMac}/staticRoutings/{staticRoutingId}',
        url: `/switches/${SW}/staticRoutings/r1`,
        body: route,
    },
    {
        method: 'deleteSwitchStaticRoute',
        args: [SW, 'r1'],
        http: 'DELETE',
        route: '/switches/{switchMac}/staticRoutings/{staticRoutingId}',
        url: `/switches/${SW}/staticRoutings/r1`,
    },
    {
        method: 'createSwitchVrf',
        args: [SW, { vrf: 'LAB', ipv6Enable: false }],
        http: 'POST',
        route: '/switches/{switchMac}/vrfs',
        url: `/switches/${SW}/vrfs`,
        body: { vrf: 'LAB', ipv6Enable: false, ipv4Enable: true },
    },
    {
        method: 'updateSwitchVrf',
        args: [SW, 'v1', { ipv6Enable: true }],
        http: 'PUT',
        route: '/switches/{switchMac}/vrfs/{vrfId}',
        url: `/switches/${SW}/vrfs/v1`,
        body: { ipv6Enable: true },
    },
    { method: 'deleteSwitchVrf', args: [SW, 'v1'], http: 'DELETE', route: '/switches/{switchMac}/vrfs/{vrfId}', url: `/switches/${SW}/vrfs/v1` },
    {
        method: 'getSwitchNetworkVlanPorts',
        args: [SW, 'n1', 10],
        http: 'GET',
        route: '/switches/{switchMac}/port-lag-networks/{networkId}/vlan/{vlan}',
        url: `/switches/${SW}/port-lag-networks/n1/vlan/10`,
    },
    {
        method: 'getSwitchesCommonNetworks',
        args: [[SW]],
        http: 'POST',
        route: '/switches/exist-network',
        url: '/switches/exist-network',
        body: { switchMacList: [SW] },
    },
    {
        method: 'getSwitchesHealthTimeline',
        args: [[SW, 'AA-BB-CC-DD-EE-02'], 1, 2],
        http: 'GET',
        route: '/switches/health/timeline',
        url: '/switches/health/timeline',
        params: { macs: `${SW},AA-BB-CC-DD-EE-02`, start: 1, end: 2 },
    },
];

describe('omadaClient/switchRouting', () => {
    const request = { request: vi.fn(), fetchPaginated: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'x' }]);
        operations = new SwitchRoutingOperations(request as never, site as never, buildPath);
    });

    it.each(sends)('$method sends $http $route', async ({ method, args, http, route: specRoute, url, body, params }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${specRoute}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args)).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            { method: http, url: `/openapi/v1/cid/sites/site-1${url}`, ...(body === undefined ? {} : { data: body }), ...(params ? { params } : {}) },
            true,
            undefined
        );
    });

    it.each([
        ['listSwitchRoutingTable', '/switches/{switchMac}/routingTable', `/switches/${SW}/routingTable`, [SW]],
        ['listSwitchOspfNeighbors', '/switches/{switchMac}/ospf-neighbors', `/switches/${SW}/ospf-neighbors`, [SW]],
        ['listSwitchStaticRoutes', '/switches/{switchMac}/staticRoutings', `/switches/${SW}/staticRoutings`, [SW]],
        ['listSwitchVrfs', '/switches/{switchMac}/vrfs', `/switches/${SW}/vrfs`, [SW]],
        ['listNetworkVlanSwitches', '/networks/{networkId}/vlans/{vlan}/switches', '/networks/n1/vlans/10/switches', ['n1', 10]],
    ] as const)('%s reads every page', async (method, specRoute, url, args) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${specRoute}`]?.get).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's2')).resolves.toEqual([{ id: 'x' }]);
        expect(request.fetchPaginated).toHaveBeenCalledWith(`/openapi/v1/cid/sites/s2${url}`, {}, undefined);
    });

    it('passes searchKey to the routing and OSPF tables', async () => {
        await operations.listSwitchRoutingTable(SW, undefined, undefined, '10.0');
        await operations.listSwitchOspfNeighbors(SW, undefined, undefined, '10.1');
        expect(request.fetchPaginated).toHaveBeenNthCalledWith(1, expect.any(String), { searchKey: '10.0' }, undefined);
        expect(request.fetchPaginated).toHaveBeenNthCalledWith(2, expect.any(String), { searchKey: '10.1' }, undefined);
    });

    it('validates static routes, VRFs and ranges before sending', async () => {
        const bad = (value: unknown): boolean => switchStaticRoutePayloadSchema.safeParse(value).success;
        expect(bad({ ...route, destinations: ['2001:db8::/32'] })).toBe(false);
        expect(bad({ ...route, nextHopIp: '2001:db8::1' })).toBe(false);
        expect(bad({ ...route, destinations: ['198.51.100.0'] })).toBe(false);
        expect(bad({ ...route, destinations: ['198.51.100.0/33'] })).toBe(false);
        expect(bad({ ...route, destinations: ['198.51.100.0/24/1'] })).toBe(false);
        expect(bad({ ...route, ipVersion: 1, destinations: ['2001:db8::/32'], nextHopIp: '2001:db8::1' })).toBe(true);
        expect(switchVrfUpdatePayloadSchema.safeParse({}).success).toBe(false);
        await expect(operations.createSwitchVrf(SW, { vrf: '..', ipv6Enable: false })).rejects.toThrow();
        await expect(operations.getSwitchesHealthTimeline([SW], 5, 5)).rejects.toThrow('start must be before end.');
        await expect(operations.getSwitchesCommonNetworks([])).rejects.toThrow('At least one switch MAC is required.');
        await expect(operations.getSwitchSdmUsage('bad')).rejects.toThrow('A valid MAC address is required.');
        await expect(operations.getSwitchNetworkVlanPorts(SW, 'n1', 5000)).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
    });
});
