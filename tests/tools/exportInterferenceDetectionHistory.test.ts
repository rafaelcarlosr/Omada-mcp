import { describe, expect, it, vi } from 'vitest';

import { registerExportInterferenceDetectionHistoryTool } from '../../src/tools/exportInterferenceDetectionHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/exportInterferenceDetectionHistory', () => {
    it('returns the exported CSV text', async () => {
        const fake = { exportInterferenceDetectionHistory: vi.fn().mockResolvedValue('NAME/SSID,BSSID\nlab,AA\n') };
        const harness = toolHarness(registerExportInterferenceDetectionHistoryTool, fake);
        const arg = 'r1';
        await expect(harness.invoke({ historyId: arg, siteId: 's1' })).resolves.toEqual({ format: 'csv', csv: 'NAME/SSID,BSSID\nlab,AA\n' });
        expect(fake.exportInterferenceDetectionHistory).toHaveBeenCalledWith(arg, 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
