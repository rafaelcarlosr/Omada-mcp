import { describe, expect, it, vi } from 'vitest';

import { registerGetWlanOptimizationStatusTool } from '../../src/tools/getWlanOptimizationStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getWlanOptimizationStatus', () => {
    it('returns what the controller reports', async () => {
        const fake = { getWlanOptimizationStatus: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetWlanOptimizationStatusTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.getWlanOptimizationStatus).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.getWlanOptimizationStatus).toHaveBeenLastCalledWith('s1', undefined);
    });
});
