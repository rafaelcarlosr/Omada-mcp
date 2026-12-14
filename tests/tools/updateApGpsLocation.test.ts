import { describe, expect, it, vi } from 'vitest';

import { registerUpdateApGpsLocationTool } from '../../src/tools/updateApGpsLocation.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateApGpsLocation', () => {
    it('checks the AP is in the site, then sends once', async () => {
        const fake = { listDevices: vi.fn().mockResolvedValue([{ mac: 'AA-BB-CC-DD-EE-01', name: 'out' }]), updateApGpsLocation: vi.fn() };
        const harness = toolHarness(registerUpdateApGpsLocationTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-01' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-01', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.updateApGpsLocation).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', undefined, undefined);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-09', dryRun: false })).rejects.toThrow('No device with MAC');
    });
});
