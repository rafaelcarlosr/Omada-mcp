import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkVlanSwitchesTool } from '../../src/tools/listNetworkVlanSwitches.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkVlanSwitches', () => {
    it('lists switches with compact ports', async () => {
        const fake = {
            listNetworkVlanSwitches: vi.fn().mockResolvedValue([{ mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }] }, { mac: 'n' }]),
        };
        const harness = toolHarness(registerListNetworkVlanSwitchesTool, fake);
        await expect(harness.invoke({ networkId: 'n1', vlan: 1 })).resolves.toEqual([
            { mac: 'm', ports: [{ port: 2, name: 'p2' }] },
            { mac: 'n', ports: [] },
        ]);
        expect(fake.listNetworkVlanSwitches).toHaveBeenCalledWith('n1', 1, undefined, undefined);
    });
});
