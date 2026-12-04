import { describe, expect, it, vi } from 'vitest';

import { registerCreateSwitchQosRuleTool } from '../../src/tools/createSwitchQosRule.js';
import { toolHarness } from '../helpers/toolHarness.js';

const rule = {
    name: 'voice',
    status: false,
    type: 1,
    ipVersion: [0],
    queue: 5,
    bindType: 1,
    deviceList: [{ mac: 'aa:bb:cc:dd:ee:01', stackDevice: false, portList: ['1/0/3', '1/0/2'], lagList: [] }],
};

describe('tools/createSwitchQosRule', () => {
    it('previews, then creates once with sorted ports and verifies despite the reordered readback', async () => {
        const rules: Record<string, unknown>[] = [];
        const fake = {
            listSwitchQosRules: vi.fn(async () => rules),
            createSwitchQosRule: vi.fn((body: Record<string, unknown>) => {
                const devices = body.deviceList as { portList: string[] }[];
                rules.push({ ...body, id: 'r1', index: 1, deviceList: devices.map((d) => ({ ...d, portList: [...d.portList].reverse() })) });
                return Promise.resolve({ failDevices: [], successDevices: [] });
            }),
        };
        const harness = toolHarness(registerCreateSwitchQosRuleTool, fake);
        await expect(harness.invoke({ payload: rule })).resolves.toMatchObject({ status: 'planned' });
        expect(fake.createSwitchQosRule).not.toHaveBeenCalled();
        await expect(harness.invoke({ payload: rule, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createSwitchQosRule).toHaveBeenCalledWith(
            expect.objectContaining({ deviceList: [{ mac: 'AA-BB-CC-DD-EE-01', stackDevice: false, portList: ['1/0/2', '1/0/3'], lagList: [] }] }),
            undefined,
            undefined
        );
    });

    it('reports switches that did not apply the rule', async () => {
        const rules: Record<string, unknown>[] = [];
        const fake = {
            listSwitchQosRules: vi.fn(async () => rules),
            createSwitchQosRule: vi.fn((body: Record<string, unknown>) => {
                rules.push({ ...body, id: 'r1' });
                return Promise.resolve({ failDevices: [{ mac: 'AA-BB-CC-DD-EE-01', errCode: -5 }], successDevices: [] });
            }),
        };
        const result = await toolHarness(registerCreateSwitchQosRuleTool, fake).invoke({ payload: rule, dryRun: false });
        expect(result.status).not.toBe('verified');
        expect(result).toMatchObject({ result: { deviceFailures: [{ errCode: -5 }] } });
    });
});
