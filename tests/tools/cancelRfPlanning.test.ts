import { describe, expect, it, vi } from 'vitest';

import { registerCancelRfPlanningTool } from '../../src/tools/cancelRfPlanning.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/cancelRfPlanning', () => {
    it('previews both statuses, then cancels once', async () => {
        const fake = {
            getRadioFrequencyPlanningResult: vi.fn().mockResolvedValue({ status: 2 }),
            getWlanOptimizationStatus: vi.fn().mockResolvedValue({ status: 2 }),
            cancelRfPlanning: vi.fn().mockResolvedValue(undefined),
        };
        const harness = toolHarness(registerCancelRfPlanningTool, fake);
        await expect(harness.invoke({})).resolves.toMatchObject({
            status: 'planned',
            result: { target: { result: { status: 2 }, rrmStatus: { status: 2 } } },
        });
        expect(fake.cancelRfPlanning).not.toHaveBeenCalled();
        await expect(harness.invoke({ siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.cancelRfPlanning).toHaveBeenCalledWith('s1', undefined);
    });
});
