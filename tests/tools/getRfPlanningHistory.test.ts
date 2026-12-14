import { describe, expect, it, vi } from 'vitest';

import { registerGetRfPlanningHistoryTool } from '../../src/tools/getRfPlanningHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getRfPlanningHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { getRfPlanningHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetRfPlanningHistoryTool, fake);
        await expect(harness.invoke({ historyId: 'h1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getRfPlanningHistory).toHaveBeenCalledWith('h1', undefined, undefined);
        await harness.invoke({ historyId: 'h1', siteId: 's1' });
        expect(fake.getRfPlanningHistory).toHaveBeenLastCalledWith('h1', 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
