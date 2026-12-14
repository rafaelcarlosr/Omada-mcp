import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { arpDetectionUpdatePayloadSchema, SwitchSecurityOperations } from '../../src/omadaClient/switchSecurity.js';

const paths: Record<string, Record<string, unknown>> = {};
for (const file of ['04.6-site-network-setting-security', '03-device']) {
    const spec = JSON.parse(readFileSync(new URL(`../../docs/openapi/${file}.json`, import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    };
    Object.assign(paths, spec.paths);
}

type Ops = InstanceType<typeof SwitchSecurityOperations>;
const SW = 'AA-BB-CC-DD-EE-01';
const impb = { port: { port: 5 }, ip: '192.0.2.10', mac: '02-00-00-00-00-01', vlan: 1 };

const sends: { method: keyof Ops; args: unknown[]; http: string; route: string; url?: string; body?: unknown }[] = [
    { method: 'getArpDetectionStatus', args: [], http: 'GET', route: '/arpDetects/status' },
    {
        method: 'setArpDetectionStatus',
        args: [{ arpDetectEnable: false }],
        http: 'PATCH',
        route: '/arpDetects/status',
        body: { arpDetectEnable: false },
    },
    { method: 'getArpDetectionPortVlans', args: [SW], http: 'POST', route: '/arpDetects/portLagVlans', body: { mac: SW } },
    {
        method: 'createArpDetection',
        args: [{ switchMac: SW, impbs: [impb] }],
        http: 'POST',
        route: '/arpDetects',
        body: { devices: [{ mac: SW, ports: [], impbs: [impb] }] },
    },
    {
        method: 'updateArpDetection',
        args: ['a1', { ports: [{ port: 5, function: 2 }] }],
        http: 'PATCH',
        route: '/arpDetects/{arpDetectId}',
        url: '/arpDetects/a1',
        body: { ports: [{ port: 5, function: 2 }] },
    },
    { method: 'deleteArpDetection', args: ['a1'], http: 'DELETE', route: '/arpDetects/{arpDetectId}', url: '/arpDetects/a1' },
    { method: 'getDhcpSnoopingStatus', args: [], http: 'GET', route: '/dhcpSnoops/status' },
    {
        method: 'setDhcpSnoopingStatus',
        args: [{ dhcpSnoopEnable: false }],
        http: 'PATCH',
        route: '/dhcpSnoops/status',
        body: { dhcpSnoopEnable: false },
    },
    {
        method: 'getDhcpSnoopingBindings',
        args: [SW, [2, 3]],
        http: 'POST',
        route: '/dhcpSnoops/impbs',
        body: { mac: SW, ports: [{ port: 2 }, { port: 3 }] },
    },
    {
        method: 'createDhcpSnooping',
        args: [{ switchMac: SW, ports: [{ port: 2 }] }],
        http: 'POST',
        route: '/dhcpSnoops',
        body: { devices: [{ mac: SW, ports: [{ port: 2 }] }] },
    },
    {
        method: 'updateDhcpSnooping',
        args: ['d1', { ports: [{ port: 3 }] }],
        http: 'PATCH',
        route: '/dhcpSnoops/{dhcpSnoopId}',
        url: '/dhcpSnoops/d1',
        body: { ports: [{ port: 3 }] },
    },
    { method: 'deleteDhcpSnooping', args: ['d1'], http: 'DELETE', route: '/dhcpSnoops/{dhcpSnoopId}', url: '/dhcpSnoops/d1' },
];

describe('omadaClient/switchSecurity', () => {
    const request = { request: vi.fn(), fetchPaginated: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'x' }]);
        operations = new SwitchSecurityOperations(request as never, site as never, buildPath);
    });

    it.each(sends)('$method sends $http $route', async ({ method, args, http, route, url, body }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args)).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            { method: http, url: `/openapi/v1/cid/sites/site-1${url ?? route}`, ...(body === undefined ? {} : { data: body }) },
            true,
            undefined
        );
    });

    it.each([
        ['listArpDetections', '/arpDetects'],
        ['listArpDetectionSwitches', '/switches/supportArpDetect'],
        ['listDhcpSnooping', '/dhcpSnoops'],
        ['listDhcpSnoopingSwitches', '/switches/supportDhcpSnoop'],
    ] as const)('%s reads every page of %s', async (method, route) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.get).toBeTruthy();
        await expect(operations[method]('s2')).resolves.toEqual([{ id: 'x' }]);
        expect(request.fetchPaginated).toHaveBeenCalledWith(`/openapi/v1/cid/sites/s2${route}`, {}, undefined);
    });

    it('refuses bad input before sending', async () => {
        await expect(operations.createDhcpSnooping({ switchMac: SW, ports: [] })).rejects.toThrow();
        await expect(operations.getDhcpSnoopingBindings('bad', [1])).rejects.toThrow('A valid MAC address is required.');
        await expect(operations.getDhcpSnoopingBindings(SW, [])).rejects.toThrow();
        await expect(operations.deleteArpDetection(' ')).rejects.toThrow('An identifier is required.');
        await expect(operations.createArpDetection({ switchMac: SW, impbs: [{ ...impb, ip: 'nope' }] })).rejects.toThrow();
        expect(arpDetectionUpdatePayloadSchema.safeParse({}).success).toBe(false);
        expect(request.request).not.toHaveBeenCalled();
    });
});
