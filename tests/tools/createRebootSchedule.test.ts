import { describe, expect, it, vi } from 'vitest';

import { registerCreateRebootScheduleTool } from '../../src/tools/createRebootSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createRebootSchedule', () => {
    it('previews with the reboot warning, creates once and verifies', async () => {
        let rows: Record<string, unknown>[] | Record<string, never> = {};
        const fake = {
            listRebootSchedules: vi.fn(() => Promise.resolve(rows)),
            createRebootSchedule: vi.fn((payload: Record<string, unknown>) => {
                rows = [{ id: 'r1', ...payload, nextExecute: 1 }];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateRebootScheduleTool, fake);
        const args = { name: 'night', status: true, time: { timingType: 2, dayOfWeek: 0, hour: 4, minute: 15 }, deviceMacs: ['aa:bb:cc:dd:ee:01'] };
        const preview = await harness.invoke(args);
        expect(preview).toMatchObject({ status: 'planned' });
        expect(JSON.stringify(preview)).toContain('reboot every time');
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createRebootSchedule).toHaveBeenCalledWith({ ...args, deviceMacs: ['AA-BB-CC-DD-EE-01'] }, undefined, undefined);
        await expect(harness.invoke({ ...args, time: { timingType: 2, hour: 4, minute: 15 } })).rejects.toThrow('dayOfWeek');
    });
});
