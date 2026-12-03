import { describe, expect, it, vi } from 'vitest';

import { registerStopApSpectralScanTool } from '../../src/tools/stopApSpectralScan.js';
import { toolHarness } from '../helpers/toolHarness.js';

const AP = 'AA-BB-CC-DD-EE-02';

describe('tools/stopApSpectralScan', () => {
    it('previews the AP, then sends once', async () => {
        const fake = {
            listDevices: vi.fn().mockResolvedValue([
                { mac: AP, name: 'ap1', type: 'ap', model: 'EAP610', status: 1 },
                { mac: 'AA-BB-CC-DD-EE-03', type: 'switch' },
            ]),
            stopApSpectralScan: vi.fn().mockResolvedValue(undefined),
        };
        const harness = toolHarness(registerStopApSpectralScanTool, fake);
        await expect(harness.invoke({ apMac: AP })).resolves.toMatchObject({ status: 'planned', result: { target: { mac: AP, name: 'ap1' } } });
        expect(fake.stopApSpectralScan).not.toHaveBeenCalled();
        await expect(harness.invoke({ apMac: AP, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.stopApSpectralScan).toHaveBeenCalledWith(AP, 's1', undefined);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-03', dryRun: false })).rejects.toThrow('No access point with MAC');
    });
});
