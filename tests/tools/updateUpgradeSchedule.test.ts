import { describe, expect, it, vi } from 'vitest';

import { registerUpdateUpgradeScheduleTool } from '../../src/tools/updateUpgradeSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateUpgradeSchedule', () => {
    it('previews, replaces once and verifies', async () => {
        const rows: Record<string, unknown>[] = [
            { id: 'u1', name: 'night', status: false, type: 0, nextExecuteTime: 2_000_000_000_000, deviceMacs: ['AA-BB-CC-DD-EE-01'] },
        ];
        const fake = {
            getUpgradeScheduleList: vi.fn(() => Promise.resolve(rows)),
            updateUpgradeSchedule: vi.fn((id: string, payload: Record<string, unknown>) => {
                rows[0] = { id, ...payload };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerUpdateUpgradeScheduleTool, fake);
        const args = {
            scheduleId: 'u1',
            name: 'weekly',
            status: false,
            type: 1,
            occurrenceTime: { timingType: 2, dayOfWeek: 0, hour: 3, minute: 30 },
            deviceMacs: ['AA-BB-CC-DD-EE-01'],
        };
        await expect(harness.invoke(args)).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.updateUpgradeSchedule).toHaveBeenCalledTimes(1);
        await expect(harness.invoke({ ...args, scheduleId: 'zz' })).rejects.toThrow('No upgrade schedule');
    });
});
