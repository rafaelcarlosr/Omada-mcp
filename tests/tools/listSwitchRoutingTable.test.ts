import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchRoutingTableTool } from '../../src/tools/listSwitchRoutingTable.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchRoutingTable', () => {
    it('returns what the controller reports', async () => {
        const fake = { listSwitchRoutingTable: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListSwitchRoutingTableTool, fake);
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', searchKey: '10.0', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listSwitchRoutingTable).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined, '10.0');
    });
});
