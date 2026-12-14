import { describe, expect, it, vi } from 'vitest';

import { registerGetWlanOptimizationDashboardHistoryTool } from '../../src/tools/getWlanOptimizationDashboardHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getWlanOptimizationDashboardHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { getWlanOptimizationDashboardHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetWlanOptimizationDashboardHistoryTool, fake);
        await expect(harness.invoke({ start: 1, end: 2 })).resolves.toEqual({ marker: 1 });
        expect(fake.getWlanOptimizationDashboardHistory).toHaveBeenCalledWith(1, 2, undefined, undefined);
        await harness.invoke({ start: 1, end: 2, siteId: 's1' });
        expect(fake.getWlanOptimizationDashboardHistory).toHaveBeenLastCalledWith(1, 2, 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
