import { describe, expect, it, vi } from 'vitest';

import { registerGetArpDetectionPortVlansTool } from '../../src/tools/getArpDetectionPortVlans.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getArpDetectionPortVlans', () => {
    it('reads the port VLAN map of one switch', async () => {
        const fake = { getArpDetectionPortVlans: vi.fn().mockResolvedValue({ portVlansMap: {} }) };
        const harness = toolHarness(registerGetArpDetectionPortVlansTool, fake);
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01' })).resolves.toEqual({ portVlansMap: {} });
        expect(fake.getArpDetectionPortVlans).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', undefined, undefined);
    });
});
