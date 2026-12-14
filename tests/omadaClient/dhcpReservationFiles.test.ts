import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DhcpReservationFileOperations } from '../../src/omadaClient/dhcpReservationFiles.js';

const paths: Record<string, Record<string, unknown>> = Object.assign(
    {},
    ...['04.7-site-network-setting-transmission', '05-site-device-config'].map(
        (name) => JSON.parse(readFileSync(new URL(`../../docs/openapi/${name}.json`, import.meta.url), 'utf8')).paths
    )
);
const route = (path: string, method: string): unknown => paths[`/openapi/v1/{omadacId}/sites/{siteId}${path}`]?.[method];
const BASE = '/openapi/v1/cid/sites/s1';
const MAC = 'AA-BB-CC-DD-EE-01';
const CSV = 'Network Name,MAC\n"Default","AA-BB-CC-DD-EE-01"\n';

describe('omadaClient/dhcpReservationFiles', () => {
    const request = {
        request: vi.fn(),
        ensureSuccess: vi.fn((value: { errorCode: number; result?: unknown; msg?: string }) => {
            if (value.errorCode !== 0) throw new Error(value.msg);
            return value.result;
        }),
    };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: DhcpReservationFileOperations;

    beforeEach(() => {
        vi.clearAllMocks();
        operations = new DhcpReservationFileOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it('exports every or chosen reservations as CSV text', async () => {
        expect(route('/setting/service/files/dhcp/export', 'get')).toBeTruthy();
        expect(route('/setting/service/files/dhcp/batch-export', 'post')).toBeTruthy();
        request.request.mockResolvedValue(CSV);
        await expect(operations.exportDhcpReservations()).resolves.toBe(CSV);
        await expect(operations.exportSelectedDhcpReservations({ selectType: 'include', macs: [MAC], netId: 'n1' })).resolves.toBe(CSV);
        await operations.exportSelectedDhcpReservations({ selectType: 'all' });
        expect(request.request.mock.calls.map((call) => call[0])).toEqual([
            { method: 'GET', url: `${BASE}/setting/service/files/dhcp/export`, responseType: 'text' },
            {
                method: 'POST',
                url: `${BASE}/setting/service/files/dhcp/batch-export`,
                responseType: 'text',
                data: { selectMacs: { selectType: 'include', macs: [MAC] }, netId: 'n1' },
            },
            {
                method: 'POST',
                url: `${BASE}/setting/service/files/dhcp/batch-export`,
                responseType: 'text',
                data: { selectMacs: { selectType: 'all', macs: [] } },
            },
        ]);
    });

    it('turns an error envelope into an error and refuses filters without MACs', async () => {
        request.request.mockResolvedValueOnce('{"errorCode":-1001,"msg":"bad"}');
        await expect(operations.exportDhcpReservations()).rejects.toThrow('bad');
        request.request.mockResolvedValueOnce('{"errorCode":0}');
        await expect(operations.exportDhcpReservations()).rejects.toThrow('envelope instead');
        request.request.mockResolvedValueOnce('{not json');
        await expect(operations.exportDhcpReservations()).resolves.toBe('{not json');
        request.request.mockResolvedValueOnce({ errorCode: -1, msg: 'json error' });
        await expect(operations.exportDhcpReservations()).rejects.toThrow('json error');
        await expect(operations.exportSelectedDhcpReservations({ selectType: 'exclude' })).rejects.toThrow('at least one MAC');
    });

    it('exports one reservation to an IP-MAC binding and checks a binding', async () => {
        expect(route('/setting/service/dhcp/{mac}/export', 'post')).toBeTruthy();
        expect(route('/ip-mac-binds/check/dhcp-res', 'post')).toBeTruthy();
        request.request.mockResolvedValue({ errorCode: 0 });
        await operations.exportDhcpReservationToIpMacBinding(MAC, 'n1', 's2');
        await operations.checkIpMacBindingDhcpReservation({ mac: MAC, ip: '192.168.0.9', interfaceId: 'n1' });
        expect(request.request.mock.calls.map((call) => call[0])).toEqual([
            { method: 'POST', url: `/openapi/v1/cid/sites/s2/setting/service/dhcp/${MAC}/export`, data: { interfaceId: 'n1' } },
            { method: 'POST', url: `${BASE}/ip-mac-binds/check/dhcp-res`, data: { mac: MAC, ip: '192.168.0.9', interfaceId: 'n1' } },
        ]);
        await expect(operations.checkIpMacBindingDhcpReservation({ mac: MAC, ip: '300.1.1.1', interfaceId: 'n1' })).rejects.toThrow();
    });
});
