import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { decodeSpectralResult, InterferenceOperations } from '../../src/omadaClient/interference.js';

const spec = JSON.parse(readFileSync(new URL('../../docs/openapi/15-insight.json', import.meta.url), 'utf8')) as {
    paths: Record<string, Record<string, unknown>>;
};

type Ops = InstanceType<typeof InterferenceOperations>;
const AP = 'AA-BB-CC-DD-EE-02';
const RUN = 'r1_17';

const sends: { method: keyof Ops; args: unknown[]; http: string; route: string; url: string; body?: unknown }[] = [
    {
        method: 'getInterferenceDetectionUnsupportedAps',
        args: [],
        http: 'GET',
        route: '/full-channel-detect/batch/info',
        url: '/full-channel-detect/batch/info',
    },
    {
        method: 'startBatchInterferenceDetection',
        args: [{ macList: [AP], enableWifiInterference: true }],
        http: 'POST',
        route: '/full-channel-detect-start',
        url: '/full-channel-detect-start',
        body: { selectType: 'include', macList: [AP], enableWifiInterference: true },
    },
    {
        method: 'getBatchInterferenceDetectionStatus',
        args: [[RUN]],
        http: 'POST',
        route: '/full-channel-detect/status',
        url: '/full-channel-detect/status',
        body: { idList: [RUN] },
    },
    {
        method: 'listInterferenceDetectionHistoryAps',
        args: [RUN],
        http: 'GET',
        route: '/full-channel-detect/{historyId}/ap-list',
        url: `/full-channel-detect/${RUN}/ap-list`,
    },
    {
        method: 'getInterferenceDetectionHistoryChannelLoad',
        args: [RUN, AP],
        http: 'GET',
        route: '/full-channel-detect/{historyId}/channel-load',
        url: `/full-channel-detect/${RUN}/channel-load?mac=${AP}`,
    },
    {
        method: 'deleteInterferenceDetectionHistory',
        args: [RUN],
        http: 'DELETE',
        route: '/full-channel-detect/{historyId}',
        url: `/full-channel-detect/${RUN}`,
    },
    {
        method: 'startApInterferenceDetection',
        args: [AP, { enableChannelUtil: true }],
        http: 'POST',
        route: '/aps/{apMac}/full-channel-detect-start',
        url: `/aps/${AP}/full-channel-detect-start`,
        body: { enableChannelUtil: true },
    },
    {
        method: 'getApChannelLoad',
        args: [AP],
        http: 'GET',
        route: '/aps/{apMac}/full-channel-detect/channel-load',
        url: `/aps/${AP}/full-channel-detect/channel-load`,
    },
    { method: 'startApSpectralScan', args: [AP], http: 'POST', route: '/aps/{apMac}/spectral-scan-start', url: `/aps/${AP}/spectral-scan-start` },
    { method: 'stopApSpectralScan', args: [AP], http: 'POST', route: '/aps/{apMac}/spectral-scan-stop', url: `/aps/${AP}/spectral-scan-stop` },
];

const lists: { method: keyof Ops; args: unknown[]; route: string; url: string; params: Record<string, unknown> }[] = [
    {
        method: 'listInterferenceDetectionAps',
        args: [],
        route: '/grid/full-channel-detect/ap-list',
        url: '/grid/full-channel-detect/ap-list',
        params: {},
    },
    {
        method: 'listInterferenceDetectionHistory',
        args: [],
        route: '/full-channel-detect/grid/scan-history',
        url: '/full-channel-detect/grid/scan-history',
        params: {},
    },
    {
        method: 'listInterferenceDetectionHistoryInterference',
        args: [RUN],
        route: '/full-channel-detect/{historyId}/grid/interference',
        url: `/full-channel-detect/${RUN}/grid/interference`,
        params: {},
    },
    {
        method: 'listInterferenceDetectionHistoryWifiInterference',
        args: [RUN, {}],
        route: '/full-channel-detect/{historyId}/grid/wifi-interference',
        url: `/full-channel-detect/${RUN}/grid/wifi-interference`,
        params: { 'filters.type': 0 },
    },
    {
        method: 'listInterferenceDetectionHistoryWifiInterference',
        args: [RUN, { apMac: AP, radioId: 1 }],
        route: '/full-channel-detect/{historyId}/grid/wifi-interference',
        url: `/full-channel-detect/${RUN}/grid/wifi-interference`,
        params: { 'filters.type': 1, 'filters.mac': AP, 'filters.radioId': 1 },
    },
    {
        method: 'listApInterference',
        args: [AP],
        route: '/aps/{apMac}/full-channel-detect/grid/interference',
        url: `/aps/${AP}/full-channel-detect/grid/interference`,
        params: {},
    },
    {
        method: 'listApWifiInterference',
        args: [AP],
        route: '/aps/{apMac}/full-channel-detect/wlan-interference',
        url: `/aps/${AP}/full-channel-detect/wlan-interference`,
        params: {},
    },
];

const deflated = (value: unknown): string => deflateSync(Buffer.from(JSON.stringify(value))).toString('base64');

describe('omadaClient/interference', () => {
    const request = { request: vi.fn(), fetchPaginated: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'x' }]);
        operations = new InterferenceOperations(request as never, site as never, buildPath);
    });

    it.each(sends)('$method sends $http to the documented route', async ({ method, args, http, route, url, body }) => {
        expect(spec.paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 'site-9', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        const expectedUrl = `/openapi/v1/cid/sites/site-9${url}`;
        expect(request.request).toHaveBeenCalledWith(
            body === undefined ? { method: http, url: expectedUrl } : { method: http, url: expectedUrl, data: body },
            true,
            { 'X-Request-ID': 'r1' }
        );
    });

    it.each(lists)('$method reads every page of the documented route', async ({ method, args, route, url, params }) => {
        expect(spec.paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.get).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args)).resolves.toEqual([{ id: 'x' }]);
        expect(request.fetchPaginated).toHaveBeenCalledWith(`/openapi/v1/cid/sites/site-1${url}`, params, undefined);
    });

    it.each([
        ['exportInterferenceDetectionHistory', RUN, '/files/sites/{siteId}/full-channel-detect/{historyId}', `/full-channel-detect/${RUN}?format=0`],
        [
            'exportApInterferenceDetection',
            AP,
            '/files/sites/{siteId}/aps/{apMac}/full-channel-detect/export',
            `/aps/${AP}/full-channel-detect/export?format=0`,
        ],
    ] as const)('%s downloads the CSV export', async (method, arg, route, url) => {
        expect(spec.paths[`/openapi/v1/{omadacId}${route}`]?.get).toBeTruthy();
        request.request.mockResolvedValueOnce('NAME/SSID,BSSID\n');
        await expect(operations[method](arg, 'site-9', { 'X-Request-ID': 'r1' })).resolves.toBe('NAME/SSID,BSSID\n');
        expect(request.request).toHaveBeenCalledWith({ method: 'GET', url: `/openapi/v1/cid/files/sites/site-9${url}`, responseType: 'text' }, true, {
            'X-Request-ID': 'r1',
        });
    });

    it('turns export error envelopes into errors, as text or as objects', async () => {
        request.ensureSuccess.mockImplementation((value: { errorCode?: number; msg?: string; result?: unknown }) => {
            if (value.errorCode !== 0) throw new Error(value.msg);
            return value.result;
        });
        request.request.mockResolvedValueOnce('{"errorCode":-39378,"msg":"No history data"}');
        await expect(operations.exportApInterferenceDetection(AP)).rejects.toThrow('No history data');
        request.request.mockResolvedValueOnce({ errorCode: -1001, msg: 'Invalid' });
        await expect(operations.exportInterferenceDetectionHistory(RUN)).rejects.toThrow('Invalid');
        request.request.mockResolvedValueOnce('{"errorCode":0}');
        await expect(operations.exportInterferenceDetectionHistory(RUN)).rejects.toThrow('instead of the exported file');
        request.request.mockResolvedValueOnce({ errorCode: 0 });
        await expect(operations.exportInterferenceDetectionHistory(RUN)).rejects.toThrow('instead of the exported file');
        // JSON-looking text that is not an envelope is returned as the file.
        request.request.mockResolvedValueOnce('{not json');
        await expect(operations.exportInterferenceDetectionHistory(RUN)).resolves.toBe('{not json');
        request.request.mockResolvedValueOnce('{"a":1}');
        await expect(operations.exportInterferenceDetectionHistory(RUN)).resolves.toBe('{"a":1}');
        request.ensureSuccess.mockImplementation((value: { result?: unknown }) => value.result);
    });

    it('decodes spectral scan results and history', async () => {
        const sample = { minRssi: -110, maxRssi: -28, scanStatus: 1 };
        for (const [route, call] of [
            ['/spectral-scan/aps/{apMac}/spectral-scan-result', () => operations.getApSpectralScanResult(AP, 3)],
            ['/spectral-scan/aps/{apMac}/spectral-scan-result/history', () => operations.getApSpectralScanHistory(AP)],
        ] as const) {
            expect(spec.paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.get).toBeTruthy();
            request.request.mockResolvedValueOnce({ errorCode: 0, result: deflated(sample) });
            await expect(call()).resolves.toEqual(sample);
        }
        expect(request.request).toHaveBeenCalledWith(
            { method: 'GET', url: `/openapi/v1/cid/sites/site-1/spectral-scan/aps/${AP}/spectral-scan-result?times=3` },
            true,
            undefined
        );
    });

    it('passes non-string results through and refuses malformed compressed data', () => {
        expect(decodeSpectralResult(null)).toBeNull();
        expect(decodeSpectralResult('')).toBe('');
        expect(() => decodeSpectralResult('not-deflate')).toThrow('not deflated base64');
        expect(() => decodeSpectralResult(deflateSync(Buffer.from('{oops')).toString('base64'))).toThrow('not JSON');
    });

    it('refuses bad MACs, ids, filters and bodies before sending', async () => {
        await expect(operations.getApChannelLoad('nope')).rejects.toThrow('A valid MAC address is required.');
        await expect(operations.deleteInterferenceDetectionHistory(' ')).rejects.toThrow('An identifier is required.');
        await expect(operations.getBatchInterferenceDetectionStatus([])).rejects.toThrow();
        await expect(operations.startBatchInterferenceDetection({ macList: [] })).rejects.toThrow();
        await expect(operations.startBatchInterferenceDetection({ macList: [AP], selectType: 'all' } as never)).rejects.toThrow();
        await expect(operations.listInterferenceDetectionHistoryWifiInterference(RUN, { radioId: 2 })).rejects.toThrow();
        await expect(operations.getApSpectralScanResult(AP, -1)).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
        expect(request.fetchPaginated).not.toHaveBeenCalled();
    });
});
