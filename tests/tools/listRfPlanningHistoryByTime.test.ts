import { describe, expect, it, vi } from 'vitest';

import { registerListRfPlanningHistoryByTimeTool } from '../../src/tools/listRfPlanningHistoryByTime.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listRfPlanningHistoryByTime', () => {
    it('returns what the controller reports', async () => {
        const fake = { listRfPlanningHistoryByTime: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListRfPlanningHistoryByTimeTool, fake);
        await expect(harness.invoke({ start: 1, end: 2 })).resolves.toEqual({ marker: 1 });
        expect(fake.listRfPlanningHistoryByTime).toHaveBeenCalledWith(1, 2, undefined, undefined);
        await harness.invoke({ start: 1, end: 2, siteId: 's1' });
        expect(fake.listRfPlanningHistoryByTime).toHaveBeenLastCalledWith(1, 2, 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
