import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CliConfigOperations } from '../../src/omadaClient/cliConfigs.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/04.2-site-network-setting-general.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;
const spec = (path: string, method: string): unknown => paths[`/openapi/v1/{omadacId}/sites/{siteId}${path}`]?.[method];
const base = '/openapi/v1/cid/sites/site-1';
const MAC = 'AA-BB-CC-DD-EE-01';

describe('omadaClient/cliConfigs', () => {
    const request = { request: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: CliConfigOperations;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        operations = new CliConfigOperations(request as never, site as never, buildPath);
    });

    const sent = (call: number): unknown => request.request.mock.calls[call - 1]?.[0];

    it('lists, reads, saves, changes and deletes CLI configurations on the spec routes', async () => {
        expect(spec('/cli/configs/cli-type/{cliType}/device-type/{deviceType}', 'get')).toBeTruthy();
        expect(spec('/cli/config/cli-type/{cliType}/config-id/{configId}', 'get')).toBeTruthy();
        expect(spec('/cli/config/cli-type/{cliType}/config-id/{configId}', 'patch')).toBeTruthy();
        expect(spec('/cli/config/cli-type/{cliType}/save', 'post')).toBeTruthy();
        expect(spec('/cli/configs/cli-type/{cliType}', 'delete')).toBeTruthy();
        await expect(operations.listCliConfigs(0, 1, 10)).resolves.toEqual({ ok: true });
        await operations.getCliConfig(1, 'c/1');
        await operations.createCliConfig(1, { name: 'n', cliConfig: '#', devices: [{ deviceMac: MAC }] });
        await operations.updateCliConfig(2, 'c1', { name: 'n', cliConfig: '#', model: 'SG2008P', modelVersion: '3.20' }, 's2');
        await operations.deleteCliConfig(0, 'c1');
        expect(sent(1)).toEqual({ method: 'GET', url: `${base}/cli/configs/cli-type/0/device-type/switch`, params: { page: 1, pageSize: 10 } });
        expect(sent(2)).toEqual({ method: 'GET', url: `${base}/cli/config/cli-type/1/config-id/c%2F1` });
        expect(sent(3)).toEqual({
            method: 'POST',
            url: `${base}/cli/config/cli-type/1/save`,
            data: { name: 'n', cliConfig: '#', devices: [{ deviceMac: MAC }], deviceType: 'switch' },
        });
        expect(sent(4)).toEqual({
            method: 'PATCH',
            url: '/openapi/v1/cid/sites/s2/cli/config/cli-type/2/config-id/c1',
            data: { name: 'n', cliConfig: '#', model: 'SG2008P', modelVersion: '3.20', deviceType: 'switch' },
        });
        expect(sent(5)).toEqual({ method: 'DELETE', url: `${base}/cli/configs/cli-type/0`, data: { configIds: ['c1'] } });
    });

    it('refuses payloads that do not fit the CLI type before sending', async () => {
        await expect(operations.createCliConfig(1, { name: 'n', cliConfig: '#' })).rejects.toThrow('at least one device');
        await expect(operations.createCliConfig(0, { name: 'n', cliConfig: '#', devices: [{ deviceMac: MAC }] })).rejects.toThrow(
            'only to a device CLI'
        );
        await expect(operations.createCliConfig(2, { name: 'n', cliConfig: '#' })).rejects.toThrow('needs model and modelVersion');
        await expect(operations.createCliConfig(0, { name: 'n', cliConfig: '#', model: 'x' })).rejects.toThrow('only to a model CLI');
        await expect(operations.createCliConfig(3, { name: 'n', cliConfig: '#' })).rejects.toThrow();
        await expect(operations.createCliConfig(0, { name: 'x'.repeat(65), cliConfig: '#' })).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
    });

    it('reads the target switches and models', async () => {
        expect(spec('/cli/config/devices/device-type/{deviceType}', 'get')).toBeTruthy();
        expect(spec('/cli/config/devices', 'get')).toBeTruthy();
        expect(spec('/cli/models/device-type/{deviceType}', 'get')).toBeTruthy();
        await operations.listCliDevices();
        await operations.listCliImportDevices();
        await operations.listCliModels();
        expect(sent(1)).toEqual({ method: 'GET', url: `${base}/cli/config/devices/device-type/switch` });
        expect(sent(2)).toEqual({ method: 'GET', url: `${base}/cli/config/devices` });
        expect(sent(3)).toEqual({ method: 'GET', url: `${base}/cli/models/device-type/switch` });
    });
});
