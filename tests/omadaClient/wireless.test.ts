import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { siteSsidPayloadSchema, WirelessOperations } from '../../src/omadaClient/wireless.js';

const spec = JSON.parse(readFileSync(new URL('../../docs/openapi/04.3-site-network-setting-network.json', import.meta.url), 'utf8')) as {
    paths: Record<string, Record<string, unknown>>;
};

type Ops = InstanceType<typeof WirelessOperations>;
const BASE = '/openapi/v1/cid/sites/s1';
const BASIC = {
    name: 'n',
    band: 3,
    guestNetEnable: false,
    security: 0,
    broadcast: false,
    vlanEnable: false,
    mloEnable: false,
    pmfMode: 3,
    enable11r: false,
};
const SSID = { ...BASIC, deviceType: 1, hidePwd: false };

const cases: { method: keyof Ops; args: unknown[]; http: string; route: string; url: string; data?: unknown }[] = [
    { method: 'getSsidConfig', args: ['x1'], http: 'GET', route: '/wireless-network/ssids/{ssidId}', url: '/wireless-network/ssids/x1' },
    {
        method: 'listDuplicateSsidNames',
        args: [],
        http: 'GET',
        route: '/wireless-network/ssids/duplicate-name',
        url: '/wireless-network/ssids/duplicate-name',
    },
    {
        method: 'listSsidApGroups',
        args: ['x1'],
        http: 'GET',
        route: '/wireless-network/ssids/{ssidId}/ap-groups',
        url: '/wireless-network/ssids/x1/ap-groups',
    },
    {
        method: 'setSsidApGroups',
        args: ['x1', ['g1']],
        http: 'PATCH',
        route: '/wireless-network/ssids/{ssidId}/ap-groups',
        url: '/wireless-network/ssids/x1/ap-groups',
        data: { apGroupIds: ['g1'] },
    },
    {
        method: 'setSsidSection',
        args: ['x1', 'enable', { ssidEnable: false }],
        http: 'PATCH',
        route: '/wireless-network/ssids/{ssidId}/enable',
        url: '/wireless-network/ssids/x1/enable',
        data: { ssidEnable: false },
    },
    {
        method: 'setSsidSection',
        args: ['x1', 'band-steer', { mode: 1 }],
        http: 'PATCH',
        route: '/wireless-network/ssids/{ssidId}/band-steer',
        url: '/wireless-network/ssids/x1/band-steer',
        data: { mode: 1 },
    },
    {
        method: 'setSsidRateControl',
        args: ['w1', 'x1', { rate2gCtrlEnable: false, rate5gCtrlEnable: false }],
        http: 'PATCH',
        route: '/wireless-network/wlans/{wlanId}/ssids/{ssidId}/update-rate-control',
        url: '/wireless-network/wlans/w1/ssids/x1/update-rate-control',
        data: { rate2gCtrlEnable: false, rate5gCtrlEnable: false },
    },
    { method: 'getApGroup', args: ['g1'], http: 'GET', route: '/ap-groups/{apGroupId}/info', url: '/ap-groups/g1/info' },
    { method: 'getApGroupCount', args: [], http: 'GET', route: '/count-ap-groups', url: '/count-ap-groups' },
    { method: 'createApGroup', args: [{ name: 'g' }], http: 'POST', route: '/ap-groups', url: '/ap-groups', data: { name: 'g' } },
    {
        method: 'updateApGroup',
        args: ['g1', { name: 'g2' }],
        http: 'PATCH',
        route: '/ap-groups/{apGroupId}',
        url: '/ap-groups/g1',
        data: { name: 'g2' },
    },
    { method: 'deleteApGroup', args: ['g1'], http: 'DELETE', route: '/ap-groups/{apGroupId}', url: '/ap-groups/g1' },
    { method: 'deleteSiteSsid', args: ['x1'], http: 'DELETE', route: '/wireless-network/ssids/{ssidId}', url: '/wireless-network/ssids/x1' },
    {
        method: 'updateSiteSsidBasicConfig',
        args: ['x1', BASIC],
        http: 'PATCH',
        route: '/wireless-network/ssids/{ssidId}/basic-config',
        url: '/wireless-network/ssids/x1/basic-config',
        data: BASIC,
    },
];

describe('omadaClient/wireless', () => {
    const request = {
        request: vi.fn(),
        fetchPaginated: vi.fn(),
        ensureSuccess: vi.fn((value: { result?: unknown }) => value.result),
    };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 's1') };
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'g1' }]);
        operations = new WirelessOperations(request as never, site as never, (path, version = 'v1') => `/openapi/${version}/cid${path}`);
    });

    it.each(cases)('$method sends $http to $route', async ({ method, args, http, route, url, data }) => {
        expect(spec.paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args, 's1', { 'X-Request-ID': 'r1' })).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith({ url: `${BASE}${url}`, method: http, ...(data === undefined ? {} : { data }) }, true, {
            'X-Request-ID': 'r1',
        });
    });

    it('reads AP groups and grouped APs as complete collections', async () => {
        await expect(operations.listApGroups()).resolves.toEqual([{ id: 'g1' }]);
        await operations.listApGroupAps('s2');
        expect(request.fetchPaginated).toHaveBeenNthCalledWith(1, `${BASE}/ap-groups`, {}, undefined, 100);
        expect(request.fetchPaginated).toHaveBeenNthCalledWith(2, '/openapi/v1/cid/sites/s2/ap-groups/aps', {}, undefined, 100);
        expect(spec.paths['/openapi/v1/{omadacId}/sites/{siteId}/ap-groups/aps']?.get).toBeTruthy();
    });

    it('lists and creates SSIDs and reads WLAN groups on the v2 routes', async () => {
        const v2 = (route: string, method: string): unknown => spec.paths[`/openapi/v2/{omadacId}/sites/{siteId}${route}`]?.[method];
        expect(v2('/wireless-network/ssids', 'get')).toBeTruthy();
        expect(v2('/wireless-network/ssids', 'post')).toBeTruthy();
        expect(v2('/wireless-network/wlans', 'get')).toBeTruthy();
        expect(v2('/wireless-network/wlans/{wlanId}', 'get')).toBeTruthy();
        const V2 = '/openapi/v2/cid/sites/s1';
        await expect(operations.listSiteSsids()).resolves.toEqual([{ id: 'g1' }]);
        expect(request.fetchPaginated).toHaveBeenCalledWith(`${V2}/wireless-network/ssids`, {}, undefined, 100);
        await operations.listSiteSsidsPage(2, 50);
        await operations.createSiteSsid({ ...SSID, chooseDevices: 1, apGroupIds: ['g1'] });
        await operations.listWlanGroupsPage({ page: 1, pageSize: 10, searchKey: 'Def' });
        await operations.getWlanGroup('w/1');
        const sent = request.request.mock.calls.map((call) => call[0]);
        expect(sent).toEqual([
            { method: 'GET', url: `${V2}/wireless-network/ssids`, params: { page: 2, pageSize: 50 } },
            { method: 'POST', url: `${V2}/wireless-network/ssids`, data: { ...SSID, chooseDevices: 1, apGroupIds: ['g1'] } },
            { method: 'GET', url: `${V2}/wireless-network/wlans`, params: { page: 1, pageSize: 10, searchKey: 'Def' } },
            { method: 'GET', url: `${V2}/wireless-network/wlans/w%2F1` },
        ]);
    });

    it('checks a v2 SSID for its AP group choice and security settings', () => {
        const issues = (value: Record<string, unknown>): string[] => {
            const result = siteSsidPayloadSchema.safeParse({ ...SSID, chooseDevices: 0, ...value });
            return result.success ? [] : result.error.issues.map((issue) => issue.message);
        };
        expect(issues({})).toEqual([]);
        expect(issues({ chooseDevices: undefined })[0]).toContain('chooseDevices is required');
        expect(issues({ chooseDevices: 1 })[0]).toContain('at least one AP group');
        expect(issues({ apGroupIds: ['g1'] })[0]).toContain('only to chooseDevices 1');
        expect(issues({ vlanEnable: true })[0]).toContain('vlanId or vlanSetting');
        expect(issues({ security: 3 })[0]).toContain('pskSetting.securityKey');
        expect(issues({ security: 2 })[0]).toContain('entSetting');
        expect(issues({ security: 4 })[0]).toContain('ppskSetting');
    });

    it('validates input before sending', async () => {
        await expect(operations.setSsidSection('x1', 'enable', {} as never)).rejects.toThrow();
        await expect(operations.setSsidSection('x1', 'rate-control' as never, {} as never)).rejects.toThrow('Unsupported SSID section');
        await expect(operations.setSsidApGroups('x1', 'g1' as never)).rejects.toThrow();
        await expect(operations.deleteApGroup(' ')).rejects.toThrow('An identifier is required.');
        await expect(operations.listSiteSsidsPage(0, 10)).rejects.toThrow();
        await expect(operations.createSiteSsid(SSID)).rejects.toThrow('chooseDevices');
        expect(request.request).not.toHaveBeenCalled();
    });
});
