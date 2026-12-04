import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchQosRulesTool } from '../../src/tools/listSwitchQosRules.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchQosRules', () => {
    it('lists the rules, optionally by name', async () => {
        const fake = { listSwitchQosRules: vi.fn().mockResolvedValue([{ id: 'r1' }]) };
        const harness = toolHarness(registerListSwitchQosRulesTool, fake);
        await expect(harness.invoke({})).resolves.toEqual([{ id: 'r1' }]);
        expect(fake.listSwitchQosRules).toHaveBeenCalledWith(undefined, undefined, undefined);
        await harness.invoke({ siteId: 's1', searchKey: 'voice' });
        expect(fake.listSwitchQosRules).toHaveBeenLastCalledWith('s1', undefined, 'voice');
    });
});
