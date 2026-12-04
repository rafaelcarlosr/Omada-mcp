import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchesRpvstInstancesTool } from '../../src/tools/getSwitchesRpvstInstances.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchesRpvstInstances', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchesRpvstInstances: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchesRpvstInstancesTool, fake);
        await expect(harness.invoke({ switchMacs: ['aa:bb:cc:dd:ee:01'], siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchesRpvstInstances).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], 's1', undefined);
    });
});
