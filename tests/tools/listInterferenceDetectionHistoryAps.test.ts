import { describe, expect, it, vi } from 'vitest';

import { registerListInterferenceDetectionHistoryApsTool } from '../../src/tools/listInterferenceDetectionHistoryAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listInterferenceDetectionHistoryAps', () => {
    it('returns what the controller reports', async () => {
        const fake = { listInterferenceDetectionHistoryAps: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListInterferenceDetectionHistoryApsTool, fake);
        await expect(harness.invoke({ historyId: 'r1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listInterferenceDetectionHistoryAps).toHaveBeenCalledWith(...(['r1', undefined, undefined] as const));
        expect(harness.schema().safeParse({ historyId: ' ' }).success).toBe(false);
    });
});
