import { describe, expect, it, vi } from 'vitest';

import { registerSetRfPlanningScheduleTool } from '../../src/tools/setRfPlanningSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setRfPlanningSchedule', () => {
    it('previews, then applies the schedule and verifies it', async () => {
        let state: Record<string, unknown> = { mode: 0, scheduleEnable: false, occurrence: { timingType: 1, hour: 0, minute: 0 } };
        const fake = {
            getRadioFrequencyPlanningConfig: vi.fn(async () => state),
            setRfPlanningSchedule: vi.fn((body: Record<string, unknown>) => {
                state = { ...state, ...body };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetRfPlanningScheduleTool, fake);
        const weekly = { scheduleEnable: true, occurrence: { timingType: 2, hour: 3, minute: 30, dayOfWeek: 0 } };
        await expect(harness.invoke(weekly)).resolves.toMatchObject({
            status: 'planned',
            result: { warnings: [expect.stringContaining('scheduled run')] },
        });
        await expect(harness.invoke({ ...weekly, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setRfPlanningSchedule).toHaveBeenCalledWith(weekly, undefined, undefined);
        await expect(harness.invoke({ scheduleEnable: false, occurrence: { timingType: 1, hour: 0, minute: 0 } })).resolves.not.toHaveProperty(
            'result.warnings'
        );
        await expect(harness.invoke({ scheduleEnable: true, occurrence: { timingType: 3, hour: 0, minute: 0 } })).rejects.toThrow('dayOfMonth');
    });
});
