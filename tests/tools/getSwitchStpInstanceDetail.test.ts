import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchStpInstanceDetailTool } from '../../src/tools/getSwitchStpInstanceDetail.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchStpInstanceDetail', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchStpInstanceDetail: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchStpInstanceDetailTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', stp: 4, vlan: 1, siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchStpInstanceDetail).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', { stp: 4, vlan: 1 }, 's1', undefined);
    });
});
