import { describe, expect, it, vi } from 'vitest';

import { registerGetRfPlanningHistoryTimelineTool } from '../../src/tools/getRfPlanningHistoryTimeline.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getRfPlanningHistoryTimeline', () => {
    it('returns what the controller reports', async () => {
        const fake = { getRfPlanningHistoryTimeline: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetRfPlanningHistoryTimelineTool, fake);
        await expect(harness.invoke({ start: 1, end: 2, type: 0 })).resolves.toEqual({ marker: 1 });
        expect(fake.getRfPlanningHistoryTimeline).toHaveBeenCalledWith(1, 2, 0, undefined, undefined);
        await harness.invoke({ start: 1, end: 2, type: 0, siteId: 's1' });
        expect(fake.getRfPlanningHistoryTimeline).toHaveBeenLastCalledWith(1, 2, 0, 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
