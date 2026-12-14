import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchOspfNeighborsTool } from '../../src/tools/listSwitchOspfNeighbors.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchOspfNeighbors', () => {
    it('returns what the controller reports', async () => {
        const fake = { listSwitchOspfNeighbors: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListSwitchOspfNeighborsTool, fake);
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listSwitchOspfNeighbors).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined, undefined);
    });
});
