import { describe, expect, it, vi } from 'vitest';

import { registerSetRfPlanningConfigTool } from '../../src/tools/setRfPlanningConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

const FLAGS = { channelDeployEnable: true, channelWidthDeployEnable: true, bandDeployEnable: true, powerAdjustEnable: true };

describe('tools/setRfPlanningConfig', () => {
    it('compares the flat readback, sends the nested body and verifies it', async () => {
        let state: Record<string, unknown> = { ...FLAGS, scheduleEnable: false, mode: 0, resource: 0 };
        const fake = {
            getRadioFrequencyPlanningConfig: vi.fn(async () => state),
            setRfPlanningConfig: vi.fn((body: { mode: number; customSetting?: Record<string, unknown> }) => {
                const { advancedSetting: _ignored, ...flags } = body.customSetting ?? {};
                state = { ...state, ...flags, mode: body.mode };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetRfPlanningConfigTool, fake);
        const customSetting = { ...FLAGS, powerAdjustEnable: false, advancedSetting: { powerMode: 0 } };
        await expect(harness.invoke({ mode: 1, customSetting })).resolves.toMatchObject({ status: 'planned' });
        const applied = await harness.invoke({ mode: 1, customSetting, siteId: 's1', dryRun: false });
        expect(applied).toMatchObject({ result: { verification: { status: 'verified' }, notVerifiedFields: ['advancedSetting'] } });
        expect(fake.setRfPlanningConfig).toHaveBeenCalledWith({ mode: 1, customSetting }, 's1', undefined);
        await expect(harness.invoke({ mode: 0, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setRfPlanningConfig).toHaveBeenLastCalledWith({ mode: 0 }, undefined, undefined);
    });

    it('needs customSetting for custom mode', async () => {
        const fake = { getRadioFrequencyPlanningConfig: vi.fn(), setRfPlanningConfig: vi.fn() };
        await expect(toolHarness(registerSetRfPlanningConfigTool, fake).invoke({ mode: 1 })).rejects.toThrow('needs customSetting');
        expect(fake.getRadioFrequencyPlanningConfig).not.toHaveBeenCalled();
    });
});
