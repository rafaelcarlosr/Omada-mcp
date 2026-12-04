import { describe, expect, it, vi } from 'vitest';

import { registerDeleteRebootScheduleTool } from '../../src/tools/deleteRebootSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteRebootSchedule', () => {
    it('deletes once and verifies it is gone (6.3 then answers {})', async () => {
        let rows: Record<string, unknown>[] | Record<string, never> = [{ id: 'r1', name: 'night' }];
        const fake = {
            listRebootSchedules: vi.fn(() => Promise.resolve(rows)),
            deleteRebootSchedule: vi.fn(() => {
                rows = {};
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteRebootScheduleTool, fake);
        await expect(harness.invoke({ scheduleId: 'r1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ scheduleId: 'r1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteRebootSchedule).toHaveBeenCalledWith('r1', undefined, undefined);
    });
});
