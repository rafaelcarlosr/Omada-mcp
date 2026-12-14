import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchQosSelectableDevicesTool } from '../../src/tools/listSwitchQosSelectableDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchQosSelectableDevices', () => {
    it('reads the paged switches or only their MACs', async () => {
        const fake = {
            listSwitchQosSelectableDevices: vi.fn().mockResolvedValue([{ mac: 'm' }]),
            getSwitchQosSelectableDeviceMacs: vi.fn().mockResolvedValue({ switchMacList: ['m'] }),
        };
        const harness = toolHarness(registerListSwitchQosSelectableDevicesTool, fake);
        await expect(harness.invoke({ ruleType: 1 })).resolves.toEqual([{ mac: 'm' }]);
        expect(fake.listSwitchQosSelectableDevices).toHaveBeenCalledWith(1, undefined, undefined, undefined);
        await expect(harness.invoke({ ruleType: 0, networkId: 'n1', macsOnly: true, siteId: 's1' })).resolves.toEqual({ switchMacList: ['m'] });
        expect(fake.getSwitchQosSelectableDeviceMacs).toHaveBeenCalledWith(0, 's1', undefined, 'n1');
        expect(harness.schema().safeParse({ ruleType: 3 }).success).toBe(false);
    });
});
