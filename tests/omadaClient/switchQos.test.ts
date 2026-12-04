import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SwitchQosOperations, switchQosDscpMappingPayloadSchema, switchQosRulePayloadSchema } from '../../src/omadaClient/switchQos.js';

const paths = (
    JSON.parse(readFileSync(new URL('../../docs/openapi/04.7-site-network-setting-transmission.json', import.meta.url), 'utf8')) as {
        paths: Record<string, Record<string, unknown>>;
    }
).paths;

type Ops = InstanceType<typeof SwitchQosOperations>;
const SW = 'AA-BB-CC-DD-EE-01';
const portRule = {
    name: 'voice',
    status: false,
    type: 1 as const,
    ipVersion: [0 as const],
    queue: 5,
    bindType: 1 as const,
    deviceList: [{ mac: SW, stackDevice: false, portList: ['1/0/2'], lagList: [] }],
};
const fullMapping = Object.fromEntries(
    Array.from({ length: 8 }, (_, queue) => [String(queue), Array.from({ length: 8 }, (_, index) => queue * 8 + index)])
) as Record<'0' | '1' | '2' | '3' | '4' | '5' | '6' | '7', number[]>;
const schedule = {
    id: 'q1',
    name: 'default',
    types: 2,
    mapping: Array.from({ length: 8 }, (_, queue) => ({ queue, type: 2, weight: queue + 1 })),
    buildIn: true,
};

const sends: { method: keyof Ops; args: unknown[]; http: string; route: string; url?: string; body?: unknown; params?: Record<string, unknown> }[] = [
    { method: 'getSwitchQosMode', args: [], http: 'GET', route: '/switch-qos/qos-mode' },
    { method: 'setSwitchQosMode', args: [{ qosMode: 1 }], http: 'PUT', route: '/switch-qos/qos-mode', body: { qosMode: 1 } },
    { method: 'createSwitchQosRule', args: [portRule], http: 'POST', route: '/switch-qos/qos-rule', body: portRule },
    {
        method: 'updateSwitchQosRule',
        args: ['r1', portRule],
        http: 'PUT',
        route: '/switch-qos/qos-rule/{qosRuleId}',
        url: '/switch-qos/qos-rule/r1',
        body: portRule,
    },
    {
        method: 'setSwitchQosRuleStatus',
        args: ['r1', true],
        http: 'PUT',
        route: '/switch-qos/qos-rule/status/{qosRuleId}',
        url: '/switch-qos/qos-rule/status/r1',
        body: { status: true },
    },
    { method: 'deleteSwitchQosRule', args: ['r1'], http: 'DELETE', route: '/switch-qos/qos-rule/{qosRuleId}', url: '/switch-qos/qos-rule/r1' },
    {
        method: 'reorderSwitchQosRules',
        args: [{ r1: 2, r2: 1 }],
        http: 'PUT',
        route: '/switch-qos/modify-index',
        body: { indexes: { r1: 2, r2: 1 } },
    },
    { method: 'getSwitchQosDscpMapping', args: [], http: 'GET', route: '/switch-qos/qos-rule/dscp-mapping' },
    {
        method: 'setSwitchQosDscpMapping',
        args: [{ mapping: fullMapping }],
        http: 'PUT',
        route: '/switch-qos/qos-rule/dscp-mapping',
        body: { mapping: fullMapping },
    },
    { method: 'getSwitchQosQueueScheduling', args: [], http: 'GET', route: '/switch-qos/qos-rule/scheduler-mapping' },
    { method: 'setSwitchQosQueueScheduling', args: [schedule], http: 'PUT', route: '/switch-qos/qos-rule/scheduler-mapping', body: schedule },
    {
        method: 'getSwitchQosSelectableDeviceMacs',
        args: [1, undefined, undefined, 'n1'],
        http: 'GET',
        route: '/switch-qos/qos-rule/selectable-devices/all',
        params: { ruleType: 1, networkId: 'n1' },
    },
    { method: 'listSwitchQosUpgradableDevices', args: [], http: 'GET', route: '/switch-qos/upgradable-devices' },
    {
        method: 'getSwitchQosDeviceInfo',
        args: [[SW]],
        http: 'POST',
        route: '/switch-qos/qos-rule/device-info',
        body: { switchMacList: [SW] },
    },
];

describe('omadaClient/switchQos', () => {
    const request = { request: vi.fn(), fetchPaginated: vi.fn(), ensureSuccess: vi.fn((value: { result?: unknown }) => value.result) };
    const site = { resolveSiteId: vi.fn(async (id?: string) => id ?? 'site-1') };
    const buildPath = vi.fn((path: string, version = 'v1') => `/openapi/${version}/cid${path}`);
    let operations: Ops;

    beforeEach(() => {
        vi.clearAllMocks();
        request.request.mockResolvedValue({ errorCode: 0, result: { ok: true } });
        request.fetchPaginated.mockResolvedValue([{ id: 'x' }]);
        operations = new SwitchQosOperations(request as never, site as never, buildPath);
    });

    it.each(sends)('$method sends $http $route', async ({ method, args, http, route, url, body, params }) => {
        expect(paths[`/openapi/v1/{omadacId}/sites/{siteId}${route}`]?.[http.toLowerCase()]).toBeTruthy();
        const fn = operations[method] as (...input: unknown[]) => Promise<unknown>;
        await expect(fn.call(operations, ...args)).resolves.toEqual({ ok: true });
        expect(request.request).toHaveBeenCalledWith(
            {
                method: http,
                url: `/openapi/v1/cid/sites/site-1${url ?? route}`,
                ...(body === undefined ? {} : { data: body }),
                ...(params ? { params } : {}),
            },
            true,
            undefined
        );
    });

    it('reads every page of the rules and the selectable switches', async () => {
        expect(paths['/openapi/v1/{omadacId}/sites/{siteId}/switch-qos/qos-rule']?.get).toBeTruthy();
        expect(paths['/openapi/v1/{omadacId}/sites/{siteId}/switch-qos/qos-rule/selectable-devices']?.get).toBeTruthy();
        await operations.listSwitchQosRules('s2', { 'X-Request-ID': 'r' }, 'voice');
        expect(request.fetchPaginated).toHaveBeenLastCalledWith(
            '/openapi/v1/cid/sites/s2/switch-qos/qos-rule',
            { searchKey: 'voice' },
            { 'X-Request-ID': 'r' }
        );
        await operations.listSwitchQosRules();
        expect(request.fetchPaginated).toHaveBeenLastCalledWith('/openapi/v1/cid/sites/site-1/switch-qos/qos-rule', {}, undefined);
        await operations.listSwitchQosSelectableDevices(0);
        expect(request.fetchPaginated).toHaveBeenLastCalledWith(
            '/openapi/v1/cid/sites/site-1/switch-qos/qos-rule/selectable-devices',
            { ruleType: 0 },
            undefined
        );
    });

    it('refuses bad input before sending', async () => {
        await expect(operations.getSwitchQosDeviceInfo([])).rejects.toThrow('At least one switch MAC is required.');
        await expect(operations.deleteSwitchQosRule(' ')).rejects.toThrow('An identifier is required.');
        await expect(operations.reorderSwitchQosRules({ r1: 0 })).rejects.toThrow();
        await expect(operations.listSwitchQosSelectableDevices(5)).rejects.toThrow();
        expect(request.request).not.toHaveBeenCalled();
    });

    it('checks the rule cross-field rules', () => {
        const issues = (rule: unknown): string[] => {
            const parsed = switchQosRulePayloadSchema.safeParse(rule);
            return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message);
        };
        expect(issues(portRule)).toEqual([]);
        expect(issues({ ...portRule, type: 0, bindType: 0, deviceList: undefined })).toEqual(['A network rule (type 0) needs lanNetworkEntries.']);
        expect(issues({ ...portRule, bindType: 0, deviceList: undefined })).toEqual([
            'A port rule (type 1) binds to chosen ports: set bindType 1 with deviceList.',
        ]);
        expect(issues({ ...portRule, deviceList: [{ mac: SW, portList: [] }] })).toEqual([
            'bindType 1 needs deviceList with at least one port or LAG.',
        ]);
        expect(issues({ ...portRule, dscp: 10 })).toEqual(['protocol, dscp, sPort and dPort apply only to custom rules (type 2).']);
        expect(
            issues({
                ...portRule,
                type: 2,
                bindType: 0,
                deviceList: [{ mac: SW, portList: ['1/0/2'] }],
                lanNetworkEntries: [{ networkId: 'a' }, { networkId: 'b' }],
            })
        ).toEqual(['A custom rule (type 2) takes at most one LAN network.', 'deviceList applies only with bindType 1.']);
        expect(issues({ ...portRule, dscpReEnable: true })).toEqual(['dscpReEnable needs dscpRe (0-63, or 64 for auto).']);
        expect(issues({ ...portRule, ipVersion: [0, 0] })).toEqual(['ipVersion entries must be unique.']);
    });

    it('needs a DSCP map that covers 0-63 once across all eight queues', () => {
        const issues = (mapping: unknown): string[] => {
            const parsed = switchQosDscpMappingPayloadSchema.safeParse({ mapping });
            return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message);
        };
        expect(issues(fullMapping)).toEqual([]);
        expect(issues({ ...fullMapping, '7': [56, 57, 58, 59, 60, 61, 62] })).toEqual(['DSCP values 63 are not mapped.']);
        expect(issues({ ...fullMapping, '7': [...fullMapping['7'], 0] })).toEqual(['DSCP 0 is also in queue 0.']);
        const { '7': _last, ...seven } = fullMapping;
        expect(issues(seven)[0]).toBe('Queues 7 are missing.');
    });
});
