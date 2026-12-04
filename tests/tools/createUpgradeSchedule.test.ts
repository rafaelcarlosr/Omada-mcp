import { describe, expect, it, vi } from 'vitest';

import { registerCreateUpgradeScheduleTool } from '../../src/tools/createUpgradeSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createUpgradeSchedule', () => {
    it('previews, creates once and verifies; warns when enabled', async () => {
        let rows: Record<string, unknown>[] | undefined;
        const fake = {
            getUpgradeScheduleList: vi.fn(() => Promise.resolve(rows)),
            createUpgradeSchedule: vi.fn((payload: Record<string, unknown>) => {
                rows = [{ id: 'u1', ...payload }];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateUpgradeScheduleTool, fake);
        const args = {
            name: 'night',
            status: true,
            type: 1,
            occurrenceTime: { timingType: 1, hour: 3, minute: 0 },
            deviceMacs: ['aa:bb:cc:dd:ee:01'],
        };
        const preview = await harness.invoke(args);
        expect(preview).toMatchObject({ status: 'planned' });
        expect(JSON.stringify(preview)).toContain('reboot');
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createUpgradeSchedule).toHaveBeenCalledWith({ ...args, deviceMacs: ['AA-BB-CC-DD-EE-01'] }, undefined, undefined);
        await expect(harness.invoke({ ...args, type: 0 })).rejects.toThrow();
    });
});
