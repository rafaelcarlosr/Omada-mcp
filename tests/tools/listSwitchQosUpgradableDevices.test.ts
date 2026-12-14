import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchQosUpgradableDevicesTool } from '../../src/tools/listSwitchQosUpgradableDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchQosUpgradableDevices', () => {
    it('returns what the controller reports', async () => {
        const fake = { listSwitchQosUpgradableDevices: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListSwitchQosUpgradableDevicesTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listSwitchQosUpgradableDevices).toHaveBeenCalledWith('s1', undefined);
    });
});
