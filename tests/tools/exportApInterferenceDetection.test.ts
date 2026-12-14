import { describe, expect, it, vi } from 'vitest';

import { registerExportApInterferenceDetectionTool } from '../../src/tools/exportApInterferenceDetection.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/exportApInterferenceDetection', () => {
    it('returns the exported CSV text', async () => {
        const fake = { exportApInterferenceDetection: vi.fn().mockResolvedValue('NAME/SSID,BSSID\nlab,AA\n') };
        const harness = toolHarness(registerExportApInterferenceDetectionTool, fake);
        const arg = 'AA-BB-CC-DD-EE-02';
        await expect(harness.invoke({ apMac: arg, siteId: 's1' })).resolves.toEqual({ format: 'csv', csv: 'NAME/SSID,BSSID\nlab,AA\n' });
        expect(fake.exportApInterferenceDetection).toHaveBeenCalledWith(arg, 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
