import { describe, expect, it, vi } from 'vitest';

import { registerGetInterferenceDetectionHistoryChannelLoadTool } from '../../src/tools/getInterferenceDetectionHistoryChannelLoad.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getInterferenceDetectionHistoryChannelLoad', () => {
    it('returns what the controller reports', async () => {
        const fake = { getInterferenceDetectionHistoryChannelLoad: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetInterferenceDetectionHistoryChannelLoadTool, fake);
        await expect(harness.invoke({ historyId: 'r1', apMac: 'AA-BB-CC-DD-EE-02' })).resolves.toEqual({ marker: 1 });
        expect(fake.getInterferenceDetectionHistoryChannelLoad).toHaveBeenCalledWith(...(['r1', 'AA-BB-CC-DD-EE-02', undefined, undefined] as const));
        expect(harness.schema().safeParse({ historyId: 'r1' }).success).toBe(false);
    });
});
