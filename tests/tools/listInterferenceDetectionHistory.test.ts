import { describe, expect, it, vi } from 'vitest';

import { registerListInterferenceDetectionHistoryTool } from '../../src/tools/listInterferenceDetectionHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listInterferenceDetectionHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { listInterferenceDetectionHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListInterferenceDetectionHistoryTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.listInterferenceDetectionHistory).toHaveBeenCalledWith(...([undefined, undefined] as const));
    });
});
