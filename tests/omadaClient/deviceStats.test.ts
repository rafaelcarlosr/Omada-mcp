import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DeviceStatsOperations } from '../../src/omadaClient/deviceStats.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/13-monitor.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;

const MAC = 'AA-BB-CC-DD-EE-01';
const query = { start: 100, end: 200, attrs: ['cpu'] };

describe('omadaClient/deviceStats', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: DeviceStatsOperations;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new DeviceStatsOperations(request as never, site as never, buildPath);
    });

    it.each([
        ['getDeviceStats5Min', '5min'],
        ['getDeviceStatsHourly', 'hourly'],
        ['getDeviceStatsDaily', 'daily'],
    ] as const)('%s posts the v2 %s route with the device type', async (method, granularity) => {
        expect(paths[`/openapi/v2/{omadacId}/sites/{siteId}/stat/{deviceMac}/${granularity}`]?.post).toBeTruthy();
        await expect(operations[method](MAC, 'switch', query, 's2')).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            { method: 'POST', url: `/openapi/v2/cid/sites/s2/stat/${MAC}/${granularity}`, data: query, params: { type: 'switch' } },
            true,
            undefined
        );
    });

    it('reads the switch statistics and chart', async () => {
        expect(paths['/openapi/v1/{omadacId}/sites/{siteId}/stat/switches/{deviceMac}']?.get).toBeTruthy();
        expect(paths['/openapi/v1/{omadacId}/sites/{siteId}/stat/switches/{deviceMac}/chart']?.post).toBeTruthy();
        await operations.getSwitchStatistics(MAC);
        await operations.getSwitchStatisticsChart(MAC, { ...query, ports: [2] });
        expect(request.request).toHaveBeenNthCalledWith(
            1,
            { method: 'GET', url: `/openapi/v1/cid/sites/site-1/stat/switches/${MAC}` },
            true,
            undefined
        );
        expect(request.request).toHaveBeenNthCalledWith(
            2,
            { method: 'POST', url: `/openapi/v1/cid/sites/site-1/stat/switches/${MAC}/chart`, data: { ...query, ports: [2] } },
            true,
            undefined
        );
    });

    it('refuses bad windows, types and MACs before sending', async () => {
        await expect(operations.getDeviceStats5Min(MAC, 'switch', { ...query, start: 300 })).rejects.toThrow('start must be before end.');
        await expect(operations.getDeviceStats5Min(MAC, 'switch', { start: 1e12, end: 2e12, attrs: ['cpu'] })).rejects.toThrow('epoch seconds');
        await expect(operations.getDeviceStatsDaily(MAC, 'router' as never, query)).rejects.toThrow();
        await expect(operations.getSwitchStatistics('bad')).rejects.toThrow('A valid MAC address is required.');
        expect(request.request).not.toHaveBeenCalled();
    });
});
