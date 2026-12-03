import { describe, expect, it, vi } from 'vitest';

import { registerGetBatchInterferenceDetectionStatusTool } from '../../src/tools/getBatchInterferenceDetectionStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getBatchInterferenceDetectionStatus', () => {
    it('returns what the controller reports', async () => {
        const fake = { getBatchInterferenceDetectionStatus: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetBatchInterferenceDetectionStatusTool, fake);
        await expect(harness.invoke({ historyIds: ['r1'], siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getBatchInterferenceDetectionStatus).toHaveBeenCalledWith(...([['r1'], 's1', undefined] as const));
        expect(harness.schema().safeParse({ historyIds: [] }).success).toBe(false);
    });
});
