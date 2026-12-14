import { describe, expect, it, vi } from 'vitest';

import { registerListRfPlanningRecentHistoryTool } from '../../src/tools/listRfPlanningRecentHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listRfPlanningRecentHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { listRfPlanningRecentHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListRfPlanningRecentHistoryTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.listRfPlanningRecentHistory).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.listRfPlanningRecentHistory).toHaveBeenLastCalledWith('s1', undefined);
    });
});
