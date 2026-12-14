import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchQosDeviceInfoTool } from '../../src/tools/getSwitchQosDeviceInfo.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchQosDeviceInfo', () => {
    it('sends the MACs in the controller form', async () => {
        const fake = { getSwitchQosDeviceInfo: vi.fn().mockResolvedValue([{ mac: 'AA-BB-CC-DD-EE-01' }]) };
        const harness = toolHarness(registerGetSwitchQosDeviceInfoTool, fake);
        await expect(harness.invoke({ switchMacs: ['aa:bb:cc:dd:ee:01'] })).resolves.toEqual([{ mac: 'AA-BB-CC-DD-EE-01' }]);
        expect(fake.getSwitchQosDeviceInfo).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], undefined, undefined);
    });
});
