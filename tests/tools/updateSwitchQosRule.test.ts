import { describe, expect, it, vi } from 'vitest';

import { registerUpdateSwitchQosRuleTool } from '../../src/tools/updateSwitchQosRule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateSwitchQosRule', () => {
    it('previews, then replaces once and verifies', async () => {
        let stored: Record<string, unknown> = {
            id: 'r1',
            index: 1,
            name: 'net',
            status: false,
            type: 0,
            ipVersion: [0],
            queue: 3,
            lanNetworkEntries: [{ networkId: 'n1' }],
            bindType: 0,
        };
        const fake = {
            listSwitchQosRules: vi.fn(async () => [stored]),
            updateSwitchQosRule: vi.fn((_id: string, body: Record<string, unknown>) => {
                stored = { ...stored, ...body };
                return Promise.resolve({ failDevices: [], successDevices: [] });
            }),
        };
        const harness = toolHarness(registerUpdateSwitchQosRuleTool, fake);
        const payload = { name: 'net', status: false, type: 0, ipVersion: [0], queue: 6, lanNetworkEntries: [{ networkId: 'n1' }], bindType: 0 };
        await expect(harness.invoke({ ruleId: 'r1', payload })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ruleId: 'r1', payload, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.updateSwitchQosRule).toHaveBeenCalledWith('r1', payload, 's1', undefined);
    });
});
