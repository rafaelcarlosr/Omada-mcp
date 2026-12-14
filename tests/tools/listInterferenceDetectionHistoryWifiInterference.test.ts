import { describe, expect, it, vi } from 'vitest';

import { registerListInterferenceDetectionHistoryWifiInterferenceTool } from '../../src/tools/listInterferenceDetectionHistoryWifiInterference.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listInterferenceDetectionHistoryWifiInterference', () => {
    it('returns what the controller reports', async () => {
        const fake = { listInterferenceDetectionHistoryWifiInterference: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListInterferenceDetectionHistoryWifiInterferenceTool, fake);
        await expect(harness.invoke({ historyId: 'r1', apMac: 'AA-BB-CC-DD-EE-02', radioId: 1 })).resolves.toEqual({ marker: 1 });
        expect(fake.listInterferenceDetectionHistoryWifiInterference).toHaveBeenCalledWith(
            ...(['r1', { apMac: 'AA-BB-CC-DD-EE-02', radioId: 1 }, undefined, undefined] as const)
        );
        expect(harness.schema().safeParse({ historyId: 'r1', radioId: 2 }).success).toBe(false);
    });
});
