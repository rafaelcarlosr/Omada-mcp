import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DeviceExtrasOperations } from '../../src/omadaClient/deviceExtras.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/03-device.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;
const spec = (path: string, method: string): unknown => paths[`/openapi/v1/{omadacId}/sites/{siteId}${path}`]?.[method];

const MAC = 'AA-BB-CC-DD-EE-01';
const base = '/openapi/v1/cid/sites/site-1';

describe('omadaClient/deviceExtras', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: DeviceExtrasOperations;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new DeviceExtrasOperations(request as never, site as never, buildPath);
    });

    const sent = (call: number): unknown => request.request.mock.calls[call - 1]?.[0];

    it('creates, renames, deletes and assigns tags on the spec routes', async () => {
        for (const method of ['post', 'patch', 'delete']) expect(spec('/devices/tag', method)).toBeTruthy();
        expect(spec('/multi-devices/tag', 'post')).toBeTruthy();
        await expect(operations.createDeviceTag(' lab ')).resolves.toEqual({ ok: true });
        await operations.renameDeviceTag('t1', 'core', 's2');
        await operations.deleteDeviceTag('t1');
        await operations.setDeviceTags({ macs: [MAC], tagIds: ['t1', 't2'] });
        expect(sent(1)).toEqual({ method: 'POST', url: `${base}/devices/tag`, data: { name: 'lab' } });
        expect(sent(2)).toEqual({ method: 'PATCH', url: '/openapi/v1/cid/sites/s2/devices/tag', data: { tagId: 't1', name: 'core' } });
        expect(sent(3)).toEqual({ method: 'DELETE', url: `${base}/devices/tag`, data: { tagId: 't1' } });
        expect(sent(4)).toEqual({ method: 'POST', url: `${base}/multi-devices/tag`, data: { macs: [MAC], tagIds: ['t1', 't2'] } });
    });

    it('refuses bad tag names, empty tag sets and bad MACs before sending', async () => {
        await expect(operations.createDeviceTag('')).rejects.toThrow();
        await expect(operations.createDeviceTag('x'.repeat(129))).rejects.toThrow();
        await expect(operations.createDeviceTag('café')).rejects.toThrow('ASCII');
        await expect(operations.setDeviceTags({ macs: [MAC], tagIds: [] })).rejects.toThrow('At least one tag');
        await expect(operations.setDeviceTags({ macs: ['nope'], tagIds: ['t1'] })).rejects.toThrow('MAC');
        await expect(operations.getDeviceRememberConfig('nope')).rejects.toThrow('MAC');
        expect(request.request).not.toHaveBeenCalled();
    });

    it('reads the timeline with flat start and end parameters', async () => {
        expect(spec('/devices/{deviceMac}/timeline', 'get')).toBeTruthy();
        await operations.getDeviceTimeline(MAC, { start: 100, end: 200 });
        expect(sent(1)).toEqual({ method: 'GET', url: `${base}/devices/${MAC}/timeline`, params: { start: 100, end: 200 } });
        await expect(operations.getDeviceTimeline(MAC, { start: 200, end: 100 })).rejects.toThrow('before');
        await expect(operations.getDeviceTimeline(MAC, { start: 1, end: 1e12 })).rejects.toThrow('seconds');
    });

    it.each([
        ['checkDeviceMacType', 'check-mac-type'],
        ['getDeviceAdoptResult', 'adopt-result'],
        ['getDeviceOnlineUpgradeResult', 'online-upgrade-result'],
        ['getDeviceRememberConfig', 'remember'],
    ] as const)('%s reads /devices/{mac}/%s', async (method, suffix) => {
        expect(spec(`/devices/{deviceMac}/${suffix}`, 'get')).toBeTruthy();
        await operations[method](MAC);
        expect(sent(1)).toEqual({ method: 'GET', url: `${base}/devices/${MAC}/${suffix}` });
    });

    it('sets the remember config to 0, 1 or 2 only', async () => {
        expect(spec('/devices/{deviceMac}/remember', 'post')).toBeTruthy();
        await operations.setDeviceRememberConfig(MAC, 2);
        expect(sent(1)).toEqual({ method: 'POST', url: `${base}/devices/${MAC}/remember`, data: { remember: 2 } });
        await expect(operations.setDeviceRememberConfig(MAC, 3 as never)).rejects.toThrow();
        expect(request.request).toHaveBeenCalledTimes(1);
    });

    it('posts uplink and incident queries and reads RadSec support', async () => {
        expect(spec('/devices/uplink-info', 'post')).toBeTruthy();
        expect(spec('/devices/incidents', 'post')).toBeTruthy();
        expect(spec('/devices/un-support-radsec', 'get')).toBeTruthy();
        await operations.getDeviceUplinkInfo([MAC]);
        await operations.getSiteDeviceIncidentCounts([MAC]);
        await operations.checkRadsecUnsupportedDevices();
        expect(sent(1)).toEqual({ method: 'POST', url: `${base}/devices/uplink-info`, data: { deviceMacs: [MAC] } });
        expect(sent(2)).toEqual({ method: 'POST', url: `${base}/devices/incidents`, data: { deviceList: [MAC] } });
        expect(sent(3)).toEqual({ method: 'GET', url: `${base}/devices/un-support-radsec` });
        await expect(operations.getDeviceUplinkInfo([])).rejects.toThrow('At least one');
    });

    it('pages the bridge-group device lists with search and tag filters', async () => {
        expect(spec('/grid/bridge-devices/adopted', 'get')).toBeTruthy();
        expect(spec('/grid/bridge-devices/pending', 'get')).toBeTruthy();
        await operations.listBridgeGroupedDevices({ page: 1, pageSize: 10, searchNames: 'ap', tagId: 't1' });
        await operations.listBridgeUngroupedDevices({ page: 2, pageSize: 5 });
        expect(sent(1)).toEqual({
            method: 'GET',
            url: `${base}/grid/bridge-devices/adopted`,
            params: { page: 1, pageSize: 10, searchNames: 'ap', 'filters.tag': 't1' },
        });
        expect(sent(2)).toEqual({ method: 'GET', url: `${base}/grid/bridge-devices/pending`, params: { page: 2, pageSize: 5 } });
    });

    it('starts the latest-firmware check and reads its task', async () => {
        expect(spec('/all-devices/start-check-latest-firmware', 'post')).toBeTruthy();
        expect(spec('/all-devices/check-latest-firmware-tasks/{taskId}', 'get')).toBeTruthy();
        await operations.startFirmwareCheck();
        await operations.getFirmwareCheckTask('task/1');
        expect(sent(1)).toEqual({ method: 'POST', url: `${base}/all-devices/start-check-latest-firmware` });
        expect(sent(2)).toEqual({ method: 'GET', url: `${base}/all-devices/check-latest-firmware-tasks/task%2F1` });
        await expect(operations.getFirmwareCheckTask(' ')).rejects.toThrow();
    });
});
