import { describe, expect, it, vi } from 'vitest';

import { registerListInterferenceDetectionHistoryInterferenceTool } from '../../src/tools/listInterferenceDetectionHistoryInterference.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listInterferenceDetectionHistoryInterference', () => {
    it('returns what the controller reports', async () => {
        const fake = { listInterferenceDetectionHistoryInterference: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListInterferenceDetectionHistoryInterferenceTool, fake);
        await expect(harness.invoke({ historyId: 'r1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listInterferenceDetectionHistoryInterference).toHaveBeenCalledWith(...(['r1', undefined, undefined] as const));
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
