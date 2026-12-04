import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchesCommonNetworksTool } from '../../src/tools/getSwitchesCommonNetworks.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchesCommonNetworks', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchesCommonNetworks: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchesCommonNetworksTool, fake);
        await expect(harness.invoke({ switchMacs: ['AA-BB-CC-DD-EE-01'], siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchesCommonNetworks).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], 's1', undefined);
    });
});
