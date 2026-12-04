import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchNetworkVlanPortsTool } from '../../src/tools/getSwitchNetworkVlanPorts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchNetworkVlanPorts', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchNetworkVlanPorts: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchNetworkVlanPortsTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', networkId: 'n1', vlan: 10, siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchNetworkVlanPorts).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'n1', 10, 's1', undefined);
    });
});
