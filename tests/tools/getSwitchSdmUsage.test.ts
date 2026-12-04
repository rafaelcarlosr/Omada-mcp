import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchSdmUsageTool } from '../../src/tools/getSwitchSdmUsage.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchSdmUsage', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchSdmUsage: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchSdmUsageTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchSdmUsage).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
