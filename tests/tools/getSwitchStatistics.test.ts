import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchStatisticsTool } from '../../src/tools/getSwitchStatistics.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchStatistics', () => {
    it('reads the switch statistics view', async () => {
        const fake = { getSwitchStatistics: vi.fn().mockResolvedValue({ portNum: 8 }) };
        const harness = toolHarness(registerGetSwitchStatisticsTool, fake);
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', siteId: 's1' })).resolves.toEqual({ portNum: 8 });
        expect(fake.getSwitchStatistics).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
