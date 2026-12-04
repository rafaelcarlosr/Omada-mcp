import { describe, expect, it, vi } from 'vitest';

import { registerStartRrmOptimizationTool } from '../../src/tools/startRrmOptimization.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/startRrmOptimization', () => {
    it('previews the RRM setting and incompatible APs, then starts once', async () => {
        const fake = {
            getRadioFrequencyPlanningResult: vi
                .fn()
                .mockResolvedValueOnce({ status: 1 })
                .mockResolvedValueOnce({ status: 0 })
                .mockResolvedValue({ status: 2 }),
            getRrmSetting: vi.fn().mockResolvedValue({ mode: 1 }),
            listRrmIncompatibleAps: vi.fn().mockResolvedValue([{ mac: 'AA-BB-CC-DD-EE-01' }]),
            startRrmOptimization: vi.fn().mockResolvedValue(undefined),
        };
        const harness = toolHarness(registerStartRrmOptimizationTool, fake);
        await expect(harness.invoke({ strategy: 0 })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { strategy: 0, rrm: { mode: 1 }, incompatibleAps: ['AA-BB-CC-DD-EE-01'] } },
        });
        await expect(harness.invoke({ strategy: 1, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.startRrmOptimization).toHaveBeenCalledWith(1, 's1', undefined);
        await expect(harness.invoke({ strategy: 0, dryRun: false })).rejects.toThrow('already in progress');
        expect(fake.startRrmOptimization).toHaveBeenCalledTimes(1);
    });
});
