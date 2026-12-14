import { describe, expect, it, vi } from 'vitest';

import { registerUpdateRebootScheduleTool } from '../../src/tools/updateRebootSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateRebootSchedule', () => {
    it('previews, replaces once and verifies', async () => {
        const rows: Record<string, unknown>[] = [
            { id: 'r1', name: 'night', status: false, time: { timingType: 1, hour: 4, minute: 0 }, deviceMacs: ['AA-BB-CC-DD-EE-01'] },
        ];
        const fake = {
            listRebootSchedules: vi.fn(() => Promise.resolve(rows)),
            updateRebootSchedule: vi.fn((id: string, payload: Record<string, unknown>) => {
                rows[0] = { id, ...payload };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerUpdateRebootScheduleTool, fake);
        const args = {
            scheduleId: 'r1',
            name: 'monthly',
            status: false,
            time: { timingType: 3, dayOfMonth: 2, hour: 5, minute: 0 },
            deviceMacs: ['AA-BB-CC-DD-EE-01'],
        };
        await expect(harness.invoke(args)).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.updateRebootSchedule).toHaveBeenCalledTimes(1);
        await expect(harness.invoke({ ...args, scheduleId: 'zz' })).rejects.toThrow('No reboot schedule');
    });
});
