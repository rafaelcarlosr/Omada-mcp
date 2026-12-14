import { describe, expect, it, vi } from 'vitest';

import { registerSetSwitchQosRuleStatusTool } from '../../src/tools/setSwitchQosRuleStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setSwitchQosRuleStatus', () => {
    it('previews, then switches the rule once and verifies', async () => {
        const stored = { id: 'r1', name: 'x', status: false };
        const fake = {
            listSwitchQosRules: vi.fn(async () => [stored]),
            setSwitchQosRuleStatus: vi.fn((_id: string, status: boolean) => {
                stored.status = status;
                return Promise.resolve({ failDevices: [], successDevices: [] });
            }),
        };
        const harness = toolHarness(registerSetSwitchQosRuleStatusTool, fake);
        await expect(harness.invoke({ ruleId: 'r1', status: true })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ruleId: 'r1', status: true, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setSwitchQosRuleStatus).toHaveBeenCalledWith('r1', true, undefined, undefined);
    });
});
