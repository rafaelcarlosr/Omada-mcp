import { describe, expect, it, vi } from 'vitest';

import { registerStartRfPlanningTool } from '../../src/tools/startRfPlanning.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/startRfPlanning', () => {
    function fakeClient(
        status: number,
        config: unknown = { mode: 0, channelDeployEnable: true, scheduleEnable: false },
        history: unknown = { firstDeploy: true }
    ) {
        return {
            getRadioFrequencyPlanningResult: vi.fn().mockResolvedValue({ status }),
            getRadioFrequencyPlanningConfig: vi.fn().mockResolvedValue(config),
            getRfPlanningDeployHistory: vi.fn().mockResolvedValue(history),
            listRfPlanningExcludedAps: vi.fn().mockResolvedValue([{ mac: 'AA-BB-CC-DD-EE-01' }]),
            startRfPlanning: vi.fn().mockResolvedValue(undefined),
        };
    }

    it('previews the config and exclusions, then starts once', async () => {
        const fake = fakeClient(1);
        const harness = toolHarness(registerStartRfPlanningTool, fake);
        await expect(harness.invoke({ strategy: 0 })).resolves.toMatchObject({
            status: 'planned',
            result: {
                target: { strategy: 0, firstDeploy: true, config: { mode: 0, channelDeployEnable: true }, excludedAps: ['AA-BB-CC-DD-EE-01'] },
            },
        });
        expect(fake.startRfPlanning).not.toHaveBeenCalled();
        await expect(harness.invoke({ strategy: 1, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.startRfPlanning).toHaveBeenCalledWith(1, 's1', undefined);
    });

    it('passes odd config and history through and refuses while a run is in progress', async () => {
        await expect(toolHarness(registerStartRfPlanningTool, fakeClient(0, 'odd', null)).invoke({ strategy: 0 })).resolves.toMatchObject({
            result: { target: { config: 'odd' } },
        });
        const busy = fakeClient(2);
        await expect(toolHarness(registerStartRfPlanningTool, busy).invoke({ strategy: 0, dryRun: false })).rejects.toThrow('already in progress');
        expect(busy.startRfPlanning).not.toHaveBeenCalled();
    });
});
