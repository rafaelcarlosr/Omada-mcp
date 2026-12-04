import { describe, expect, it, vi } from 'vitest';

import { registerGetRfPlanningDeployHistoryTool } from '../../src/tools/getRfPlanningDeployHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getRfPlanningDeployHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { getRfPlanningDeployHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetRfPlanningDeployHistoryTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.getRfPlanningDeployHistory).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.getRfPlanningDeployHistory).toHaveBeenLastCalledWith('s1', undefined);
    });
});
