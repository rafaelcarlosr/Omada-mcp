import { describe, expect, it, vi } from 'vitest';

import { registerListIntelliRecoverDevicesTool } from '../../src/tools/listIntelliRecoverDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listIntelliRecoverDevices', () => {
    it('lists monitored devices, or eligible ones with eligible:true', async () => {
        const fake = {
            listMonitoredDevices: vi.fn().mockResolvedValue({ data: ['m'] }),
            listEligibleMonitorDevices: vi.fn().mockResolvedValue({ data: ['e'] }),
        };
        const harness = toolHarness(registerListIntelliRecoverDevicesTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ data: ['m'] });
        await expect(harness.invoke({ eligible: true, page: 2 })).resolves.toEqual({ data: ['e'] });
        expect(fake.listEligibleMonitorDevices).toHaveBeenCalledWith(2, 10, undefined, undefined);
    });
});
