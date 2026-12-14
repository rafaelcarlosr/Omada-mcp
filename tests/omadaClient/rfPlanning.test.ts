import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RfPlanningOperations } from '../../src/omadaClient/rfPlanning.js';

const paths: Record<string, Record<string, unknown>> = {};
for (const file of ['04.2-site-network-setting-general', '04.3-site-network-setting-network', '05-site-device-config']) {
    const spec = JSON.parse(readFileSync(new URL(`../../docs/openapi/${file}.json`, import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    };
    Object.assign(paths, spec.paths);
}

type Ops = InstanceType<typeof RfPlanningOperations>;
const AP = 'AA-BB-CC-DD-EE-02';
const RUN = 'h1_17';
const T0 = 1_796_000_000_000;
const T1 = T0 + 3_600_000;

const sends: {
    method: keyof Ops;
    args: unknown[];
    http: string;
    route: string;
    url?: string;
    body?: unknown;
    params?: Record<string, unknown>;
}[] = [
    { method: 'getRrmSetting', args: [], http: 'GET', route: '/rrm/config' },
    {
        method: 'setRrmSetting',
        args: [{ mode: 1, timeRangeEnable: false }],
        http: 'PUT',
        route: '/rrm/config',
        body: { mode: 1, timeRangeEnable: false },
    },
    {
        method: 'setRfPlanningConfig',
        args: [
            {
                mode: 1,
                customSetting: { channelDeployEnable: true, channelWidthDeployEnable: true, bandDeployEnable: true, powerAdjustEnable: false },
            },
        ],
        http: 'PUT',
        route: '/rfPlanning/config',
        body: {
            mode: 1,
            customSetting: { channelDeployEnable: true, channelWidthDeployEnable: true, bandDeployEnable: true, powerAdjustEnable: false },
        },
    },
    {
        method: 'setRfPlanningSchedule',
        args: [{ scheduleEnable: true, occurrence: { timingType: 2, hour: 3, minute: 30, dayOfWeek: 0 } }],
        http: 'PUT',
        route: '/rfPlanning/schedule/config',
        body: { scheduleEnable: true, occurrence: { timingType: 2, hour: 3, minute: 30, dayOfWeek: 0 } },
    },
    {
        method: 'addRfPlanningExcludedAps',
        args: [[AP]],
        http: 'PUT',
        route: '/rfPlanning/excludeAps',
        body: { delete: false, selectMacs: { selectType: 'include', macs: [AP] } },
    },
    {
        method: 'removeRfPlanningExcludedAps',
        args: [[AP]],
        http: 'POST',
        route: '/rfPlanning/excludeAps/delete',
        body: { selectType: 'include', macs: [AP] },
    },
    { method: 'startRfPlanning', args: [0], http: 'POST', route: '/cmd/rfPlanning/optimization', body: { optimizationStrategy: 0 } },
    { method: 'startRrmOptimization', args: [1], http: 'POST', route: '/cmd/rfPlanning/rrmOptimization', body: { optimizationStrategy: 1 } },
    { method: 'cancelRfPlanning', args: [], http: 'POST', route: '/cmd/rfPlanning/cancel' },
    { method: 'getRfPlanningDeployHistory', args: [], http: 'GET', route: '/rfplanning/history' },
    { method: 'listRfPlanningRecentHistory', args: [], http: 'GET', route: '/rfPlanning/history/last20times' },
    {
        method: 'getRfPlanningHistoryTimeline',
        args: [T0, T1, 1],
        http: 'GET',
        route: '/rfPlanning/history/timeline',
        params: { start: T0, end: T1, type: 1 },
    },
    { method: 'getRfPlanningHistory', args: [RUN], http: 'GET', route: '/planningHistory/{id}', url: `/planningHistory/${RUN}` },
    {
        method: 'applyRfPlanningHistory',
        args: [RUN, 2],
        http: 'POST',
        route: '/planningHistory/{id}',
        url: `/planningHistory/${RUN}`,
        body: { appliedConfig: 2 },
    },
    { method: 'deleteRfPlanningHistory', args: [RUN], http: 'DELETE', route: '/planningHistory/{id}', url: `/planningHistory/${RUN}` },
    {
        method: 'deleteRfPlanningHistories',
        args: [[RUN], T0, T1],
        http: 'POST',
        route: '/planningHistory/batch/delete',
        body: { type: 'include', ids: [RUN], start: T0, end: T1 },
    },
    { method: 'getWlanOptimizationStatus', args: [], http: 'GET', route: '/rfPlanning/dashboard/status' },
    { method: 'getWlanOptimizationDashboard', args: [T0, T1], http: 'GET', route: '/rfPlanning/dashboard', params: { start: T0, end: T1 } },
    {
        method: 'getWlanOptimizationDashboardHistory',
        args: [T0, T1],
        http: 'GET',
        route: '/rfPlanning/dashboard/history',
        params: { start: T0, end: T1 },
    },
    {
        method: 'setRoamingSetting',
        args: [{ roaming: { fastRoamingEnable: true, aiRoamingEnable: false } }],
        http: 'PATCH',
        route: '/roaming',
        body: { roaming: { fastRoamingEnable: true, aiRoamingEnable: false } },
    },
    { method: 'setMeshSetting', args: [{ mesh: { meshEnable: false } }], http: 'PATCH', route: '/mesh', body: { mesh: { meshEnable: false } } },
    {
        method: 'setBandSteeringSetting',
        args: [{ bandSteeringForMultiBand: { mode: 2 } }],
        http: 'PATCH',
        route: '/band-steering',
        body: { bandSteeringForMultiBand: { mode: 2 } },
    },
    {
        method: 'setBeaconControlSetting',
        args: [{ airtimeFairness: { enable2g: true, enable5g: false, enable6g: false } }],
        http: 'PATCH',
        route: '/beacon-control',
        body: { airtimeFairness: { enable2g: true, enable5g: false, enable6g: false } },
    },
];

const lists: { method: keyof Ops; args: unknown[]; route: string; params: Record<string, unknown>; pageParams?: string[] }[] = [
    { method: 'listRrmIncompatibleAps', args: [], route: '/rrm/incompatible', params: {} },
    { method: 'listRfPlanningHistory', args: [], route: '/planningHistory', params: {} },
    { method: 'listRfPlanningExcludedAps', args: [], route: '/rfPlanning/excludeAps', params: {}, pageParams: ['currentPage', 'currentPageSize'] },
    {
        method: 'listRfPlanningHistoryByTime',
        args: [T0, T1],
        route: '/planningHistoryByTime',
        params: { start: T0, end: T1 },
        pageParams: ['currentPage', 'currentPageSize'],
    },
];

/** A one-entry ZIP shaped like the controller's export (data descriptor flag, sizes in the central directory). */
function zipOf(name: string, text: string): Buffer {
    const fileName = Buffer.from(name);
    const raw = Buffer.from(text);
    const data = deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(0x0808, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(fileName.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(fileName.length, 28);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(1, 8);
    end.writeUInt16LE(1, 10);
    end.writeUInt32LE(46 + fileName.length, 12);
    end.writeUInt32LE(30 + fileName.length + data.length, 16);
    return Buffer.concat([local, fileName, data, central, fileName, end]);
}

describe('omadaClient/rfPlanning', () => {
    const request = { request: vi.fn(), fetchPaginated: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'x' }]);
        request.ensureSuccess.mockImplementation((value: { result?: unknown }) => value.result);
        operations = new RfPlanningOperations(request as never, site as never, buildPath);
    });

    it.each(sends)('$method sends $http to the documented route', async ({ method, args, http, route, url, body, params }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 'site-9', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            {
                method: http,
                url: `/openapi/v1/cid/sites/site-9${url ?? route}`,
                ...(body === undefined ? {} : { data: body }),
                ...(params === undefined ? {} : { params }),
            },
            true,
            { 'X-Request-ID': 'r1' }
        );
    });

    it.each(lists)('$method reads every page of the documented route', async ({ method, args, route, params, pageParams }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.get).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args)).resolves.toEqual([{ id: 'x' }]);
        const expected = [`/openapi/v1/cid/sites/site-1${route}`, params, undefined, ...(pageParams ? [200, pageParams] : [])];
        expect(request.fetchPaginated).toHaveBeenCalledWith(...expected);
    });

    it('exports runs as the CSV files inside the ZIP, with the fields 6.3 reads', async () => {
        expect(paths['/openapi/v1/{omadacId}/files/sites/{siteId}/rfPlanning/history/export']?.post).toBeTruthy();
        request.request.mockResolvedValueOnce(zipOf('2026-12-04-00-05-15.csv', '﻿TIME,APs\n"2026",1\n'));
        await expect(
            operations.exportRfPlanningHistory({ start: T0, end: T1, historyIds: [RUN] }, 'site-9', { 'X-Request-ID': 'r1' })
        ).resolves.toEqual([{ name: '2026-12-04-00-05-15.csv', csv: 'TIME,APs\n"2026",1\n' }]);
        expect(request.request).toHaveBeenCalledWith(
            {
                method: 'POST',
                url: '/openapi/v1/cid/files/sites/site-9/rfPlanning/history/export',
                data: { type: 'include', ids: [RUN], format: 0, start: T0, end: T1 },
                responseType: 'arraybuffer',
            },
            true,
            { 'X-Request-ID': 'r1' }
        );
        const zip = zipOf('a.csv', 'x');
        request.request.mockResolvedValueOnce(zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.length));
        await expect(operations.exportRfPlanningHistory({ start: T0, end: T1 })).resolves.toEqual([{ name: 'a.csv', csv: 'x' }]);
        expect(request.request).toHaveBeenLastCalledWith(
            expect.objectContaining({ data: { type: 'all', format: 0, start: T0, end: T1 } }),
            true,
            undefined
        );
    });

    it('turns export error envelopes into errors', async () => {
        request.ensureSuccess.mockImplementation((value: { errorCode?: number; msg?: string; result?: unknown }) => {
            if (value.errorCode !== 0) throw new Error(value.msg);
            return value.result;
        });
        const window = { start: T0, end: T1 };
        request.request.mockResolvedValueOnce(Buffer.from('{"errorCode":-1001,"msg":"Parameter [type] must not be null."}'));
        await expect(operations.exportRfPlanningHistory(window)).rejects.toThrow('must not be null');
        request.request.mockResolvedValueOnce('{"errorCode":-1,"msg":"General error."}');
        await expect(operations.exportRfPlanningHistory(window)).rejects.toThrow('General error.');
        request.request.mockResolvedValueOnce({ errorCode: -2, msg: 'Object error' });
        await expect(operations.exportRfPlanningHistory(window)).rejects.toThrow('Object error');
        for (const value of [Buffer.from('<html>500</html>'), Buffer.from('{"errorCode":0}'), Buffer.from('[1]'), 42, null]) {
            request.request.mockResolvedValueOnce(value);
            await expect(operations.exportRfPlanningHistory(window)).rejects.toThrow('did not return the exported ZIP file');
        }
    });

    it('refuses bad input before sending', async () => {
        await expect(operations.setRrmSetting({ mode: 2, timeRangeEnable: false } as never)).rejects.toThrow();
        await expect(operations.setRrmSetting({ mode: 0, timeRangeEnable: false, resource: 1 } as never)).rejects.toThrow();
        await expect(operations.setRfPlanningConfig({ mode: 1 })).rejects.toThrow('needs customSetting');
        await expect(operations.setRfPlanningSchedule({ scheduleEnable: true, occurrence: { timingType: 4, hour: 1, minute: 0 } })).rejects.toThrow(
            'timingType is 1 daily'
        );
        await expect(operations.setRfPlanningSchedule({ scheduleEnable: true, occurrence: { timingType: 2, hour: 1, minute: 0 } })).rejects.toThrow(
            'dayOfWeek'
        );
        await expect(
            operations.setRfPlanningSchedule({ scheduleEnable: true, occurrence: { timingType: 3, hour: 1, minute: 0, dayOfMonth: 0 } })
        ).rejects.toThrow('dayOfMonth');
        await expect(operations.addRfPlanningExcludedAps([])).rejects.toThrow();
        await expect(operations.removeRfPlanningExcludedAps(['nope'])).rejects.toThrow('A valid MAC address is required.');
        await expect(operations.startRfPlanning(2 as never)).rejects.toThrow();
        await expect(operations.applyRfPlanningHistory(RUN, 3 as never)).rejects.toThrow();
        await expect(operations.getRfPlanningHistory(' ')).rejects.toThrow('An identifier is required.');
        await expect(operations.deleteRfPlanningHistories([], T0, T1)).rejects.toThrow();
        await expect(operations.getRfPlanningHistoryTimeline(-1, T1, 0)).rejects.toThrow('epoch milliseconds');
        await expect(operations.getWlanOptimizationDashboard(T1, T0)).rejects.toThrow('at most 24 hours');
        await expect(operations.getWlanOptimizationDashboardHistory(T0, T0 + 25 * 3_600_000)).rejects.toThrow('at most 24 hours');
        await expect(operations.exportRfPlanningHistory({ start: T0, end: T1, historyIds: [] })).rejects.toThrow();
        await expect(operations.setBandSteeringSetting({ bandSteeringForMultiBand: { mode: 1 }, extra: 1 } as never)).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
        expect(request.fetchPaginated).not.toHaveBeenCalled();
    });
});
