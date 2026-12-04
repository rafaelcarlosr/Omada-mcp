import { describe, expect, it, vi } from 'vitest';

import { registerDeleteSwitchQosRuleTool } from '../../src/tools/deleteSwitchQosRule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteSwitchQosRule', () => {
    it('previews, then deletes once and verifies the rule is gone', async () => {
        let rules = [{ id: 'r1', name: 'x' }];
        const fake = {
            listSwitchQosRules: vi.fn(async () => rules),
            deleteSwitchQosRule: vi.fn(() => {
                rules = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteSwitchQosRuleTool, fake);
        await expect(harness.invoke({ ruleId: 'r1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ruleId: 'r1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteSwitchQosRule).toHaveBeenCalledTimes(1);
    });
});
