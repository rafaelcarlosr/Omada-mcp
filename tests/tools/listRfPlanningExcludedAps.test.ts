import { describe, expect, it, vi } from 'vitest';

import { registerListRfPlanningExcludedApsTool } from '../../src/tools/listRfPlanningExcludedAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listRfPlanningExcludedAps', () => {
    it('returns what the controller reports', async () => {
        const fake = { listRfPlanningExcludedAps: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListRfPlanningExcludedApsTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.listRfPlanningExcludedAps).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.listRfPlanningExcludedAps).toHaveBeenLastCalledWith('s1', undefined);
    });
});
