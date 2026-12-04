import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanNetworkViewOperations } from '../../src/omadaClient/lanNetworkViews.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/04.3-site-network-setting-network.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;
const spec = (version: string, path: string): unknown => paths[`/openapi/${version}/{omadacId}/sites/{siteId}${path}`]?.get;
const base = '/openapi/v1/cid/sites/site-1';
const vlanBase = `${base}/networks/n%2F1/vlan/10`;

describe('omadaClient/lanNetworkViews', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: LanNetworkViewOperations;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new LanNetworkViewOperations(request as never, site as never, buildPath);
    });

    const sent = (call: number): unknown => request.request.mock.calls[call - 1]?.[0];

    it('reads the VLAN views of a network', async () => {
        for (const suffix of ['devices', 'ports', 'ssids', 'device-support-ports']) {
            expect(spec('v1', `/networks/{networkId}/vlan/{vlan}/${suffix}`)).toBeTruthy();
        }
        await expect(operations.listNetworkVlanDevices('n/1', 10)).resolves.toEqual({ ok: true });
        await operations.listNetworkVlanPorts('n/1', 10, 1, 10);
        await operations.listNetworkVlanSsids('n/1', 10, 2, 5);
        await operations.getNetworkVlanDeviceSupportPorts('n/1', 10);
        expect(sent(1)).toEqual({ method: 'GET', url: `${vlanBase}/devices` });
        expect(sent(2)).toEqual({ method: 'GET', url: `${vlanBase}/ports`, params: { page: 1, pageSize: 10 } });
        expect(sent(3)).toEqual({ method: 'GET', url: `${vlanBase}/ssids`, params: { page: 2, pageSize: 5 } });
        expect(sent(4)).toEqual({ method: 'GET', url: `${vlanBase}/device-support-ports` });
        await expect(operations.listNetworkVlanDevices('n1', 4095)).rejects.toThrow();
        await expect(operations.listNetworkVlanPorts('n1', 1, 0, 10)).rejects.toThrow();
    });

    it('reads paged lists with search', async () => {
        for (const path of ['/networks/vlans', '/networks/devices', '/networks/client', '/lan-switch-setting']) expect(spec('v1', path)).toBeTruthy();
        await operations.listVlanPurposeNetworks({ page: 1, pageSize: 10, searchKey: 'iot' });
        await operations.listDhcpServerDevices(1, 20);
        await operations.listNetworkClients({ page: 1, pageSize: 10 });
        await operations.listLanSwitchSettings(1, 10, 's2');
        expect(sent(1)).toEqual({ method: 'GET', url: `${base}/networks/vlans`, params: { page: 1, pageSize: 10, searchKey: 'iot' } });
        expect(sent(2)).toEqual({ method: 'GET', url: `${base}/networks/devices`, params: { page: 1, pageSize: 20 } });
        expect(sent(3)).toEqual({ method: 'GET', url: `${base}/networks/client`, params: { page: 1, pageSize: 10 } });
        expect(sent(4)).toEqual({ method: 'GET', url: '/openapi/v1/cid/sites/s2/lan-switch-setting', params: { page: 1, pageSize: 10 } });
    });

    it('reads the per-network process and DHCP server state', async () => {
        for (const suffix of ['brief-process', 'process', 'dhcp-server/capabilities', 'dhcp-server-info']) {
            expect(spec('v1', `/networks/{networkId}/${suffix}`)).toBeTruthy();
        }
        await operations.getNetworkBriefProcess('n1');
        await operations.getNetworkProcess('n1');
        await operations.getNetworkDhcpServerCapabilities('n1');
        await operations.getNetworkDhcpServerInfo('n1');
        expect(sent(1)).toEqual({ method: 'GET', url: `${base}/networks/n1/brief-process` });
        expect(sent(2)).toEqual({ method: 'GET', url: `${base}/networks/n1/process` });
        expect(sent(3)).toEqual({ method: 'GET', url: `${base}/networks/n1/dhcp-server/capabilities` });
        expect(sent(4)).toEqual({ method: 'GET', url: `${base}/networks/n1/dhcp-server-info` });
        await expect(operations.getNetworkProcess(' ')).rejects.toThrow();
    });

    it('reads the v2 isolation interfaces and the v3 network list', async () => {
        expect(spec('v2', '/lan-networks/isolate/interfaces')).toBeTruthy();
        expect(spec('v3', '/lan-networks')).toBeTruthy();
        await operations.listIsolationInterfaces();
        await operations.listIsolationInterfaces(1, 'lan');
        await operations.listLanNetworksV3(1, 10);
        expect(sent(1)).toEqual({ method: 'GET', url: '/openapi/v2/cid/sites/site-1/lan-networks/isolate/interfaces', params: {} });
        expect(sent(2)).toEqual({
            method: 'GET',
            url: '/openapi/v2/cid/sites/site-1/lan-networks/isolate/interfaces',
            params: { isolation_filter: 1, searchKey: 'lan' },
        });
        expect(sent(3)).toEqual({ method: 'GET', url: '/openapi/v3/cid/sites/site-1/lan-networks', params: { page: 1, pageSize: 10 } });
        await expect(operations.listIsolationInterfaces(3 as never)).rejects.toThrow();
    });
});
