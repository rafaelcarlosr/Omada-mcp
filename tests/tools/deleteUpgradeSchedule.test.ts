import { describe, expect, it, vi } from 'vitest';

import { registerDeleteUpgradeScheduleTool } from '../../src/tools/deleteUpgradeSchedule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteUpgradeSchedule', () => {
    it('deletes once and verifies it is gone (6.3 then answers {})', async () => {
        let rows: Record<string, unknown>[] | Record<string, never> = [{ id: 'u1', name: 'night' }];
        const fake = {
            getUpgradeScheduleList: vi.fn(() => Promise.resolve(rows)),
            deleteUpgradeSchedule: vi.fn(() => {
                rows = {};
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteUpgradeScheduleTool, fake);
        await expect(harness.invoke({ scheduleId: 'u1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ scheduleId: 'u1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteUpgradeSchedule).toHaveBeenCalledWith('u1', undefined, undefined);
    });
});
