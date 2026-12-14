import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchRpvstInstancesTool } from '../../src/tools/getSwitchRpvstInstances.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchRpvstInstances', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchRpvstInstances: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchRpvstInstancesTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchRpvstInstances).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
