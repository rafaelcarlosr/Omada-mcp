import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkCheckOperations } from '../../src/omadaClient/networkChecks.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/04.3-site-network-setting-network.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;
const MAC = '3C-64-CF-DA-6E-8B';
const ports = { macs: [MAC], vlanType: 0, vlan: 3901 };
const network = { name: 'n', igmpSnoopEnable: false, deviceType: 3, vlanType: 0, vlan: 3901 };

type Ops = InstanceType<typeof NetworkCheckOperations>;
const cases: { method: keyof Ops; args: unknown[]; route: string; spec?: string; data: unknown }[] = [
    { method: 'checkVlanPortSupport', args: [[3901]], route: '/networks/device-support-ports', data: { vlanIds: [3901] } },
    { method: 'listNewNetworkDevicePorts', args: [ports], route: '/networks/devices/ports', data: ports },
    {
        method: 'listNetworkChangeDevicePorts',
        args: ['n1', ports],
        route: '/networks/n1/devices/ports',
        spec: '/networks/{networkId}/devices/ports',
        data: ports,
    },
    { method: 'checkNewLanNetwork', args: [network], route: '/networks/param-check', data: network },
    {
        method: 'checkLanNetworkChange',
        args: ['n1', network],
        route: '/networks/n1/param-check',
        spec: '/networks/{networkId}/param-check',
        data: network,
    },
];

describe('omadaClient/networkChecks', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new NetworkCheckOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it.each(cases)('$method posts to $route', async ({ method, args, route, spec, data }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${spec ?? route}`]?.post).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's1', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith({ method: 'POST', url: `/openapi/v1/cid/sites/s1${route}`, data }, true, {
            'X-Request-ID': 'r1',
        });
    });

    it('validates queries before sending', async () => {
        await expect(operations.checkVlanPortSupport([])).rejects.toThrow('At least one VLAN');
        await expect(operations.checkVlanPortSupport([4095])).rejects.toThrow();
        await expect(operations.listNewNetworkDevicePorts({ ...ports, macs: [] })).rejects.toThrow('At least one device MAC');
        await expect(operations.listNewNetworkDevicePorts({ macs: [MAC], vlanType: 0 })).rejects.toThrow('vlanType 0 needs vlan');
        await expect(operations.listNewNetworkDevicePorts({ macs: [MAC], vlanType: 1 })).rejects.toThrow('vlanType 1 needs vlans');
        await expect(operations.checkNewLanNetwork({ name: 'n' } as never)).rejects.toThrow();
        await expect(operations.checkLanNetworkChange(' ', network)).rejects.toThrow('identifier');
        expect(request.request).not.toHaveBeenCalled();
    });
});
