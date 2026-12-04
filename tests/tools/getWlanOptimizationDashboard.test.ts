import { describe, expect, it, vi } from 'vitest';

import { registerGetWlanOptimizationDashboardTool } from '../../src/tools/getWlanOptimizationDashboard.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getWlanOptimizationDashboard', () => {
    it('returns what the controller reports', async () => {
        const fake = { getWlanOptimizationDashboard: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetWlanOptimizationDashboardTool, fake);
        await expect(harness.invoke({ start: 1, end: 2 })).resolves.toEqual({ marker: 1 });
        expect(fake.getWlanOptimizationDashboard).toHaveBeenCalledWith(1, 2, undefined, undefined);
        await harness.invoke({ start: 1, end: 2, siteId: 's1' });
        expect(fake.getWlanOptimizationDashboard).toHaveBeenLastCalledWith(1, 2, 's1', undefined);
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
