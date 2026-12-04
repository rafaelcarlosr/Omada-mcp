import { describe, expect, it, vi } from 'vitest';

import { registerListRfPlanningHistoryTool } from '../../src/tools/listRfPlanningHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listRfPlanningHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { listRfPlanningHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListRfPlanningHistoryTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.listRfPlanningHistory).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.listRfPlanningHistory).toHaveBeenLastCalledWith('s1', undefined);
    });
});
