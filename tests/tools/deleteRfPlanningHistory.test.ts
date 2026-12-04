import { describe, expect, it, vi } from 'vitest';

import { registerDeleteRfPlanningHistoryTool } from '../../src/tools/deleteRfPlanningHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteRfPlanningHistory', () => {
    function fakeClient() {
        let runs = [
            { planningHistroyId: 'h1', time: 5_000, mode: 1, apNum: 1, isAppliedSuccess: true },
            { planningHistroyId: 'h2', time: 9_000, mode: 1, msg: 'No APs available for WLAN Optimization.' },
            { planningHistroyId: 'h3' },
        ];
        const drop = (ids: string[]): Promise<undefined> => {
            runs = runs.filter((run) => !ids.includes(run.planningHistroyId));
            return Promise.resolve(undefined);
        };
        return {
            listRfPlanningHistory: vi.fn(async () => runs),
            deleteRfPlanningHistory: vi.fn((id: string) => drop([id])),
            deleteRfPlanningHistories: vi.fn((ids: string[]) => drop(ids)),
        };
    }

    it('previews, deletes one run by id and verifies it is gone', async () => {
        const fake = fakeClient();
        const harness = toolHarness(registerDeleteRfPlanningHistoryTool, fake);
        await expect(harness.invoke({ historyIds: ['h2'] })).resolves.toMatchObject({
            status: 'planned',
            result: { target: [{ planningHistroyId: 'h2', msg: 'No APs available for WLAN Optimization.' }] },
        });
        await expect(harness.invoke({ historyIds: ['h2', 'h2'], siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteRfPlanningHistory).toHaveBeenCalledWith('h2', 's1', undefined);
        expect(fake.deleteRfPlanningHistories).not.toHaveBeenCalled();
    });

    it('deletes several runs with the window 6.3 needs and refuses unknown ids', async () => {
        const fake = fakeClient();
        const harness = toolHarness(registerDeleteRfPlanningHistoryTool, fake);
        await expect(harness.invoke({ historyIds: ['h1', 'h2', 'h3'], dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteRfPlanningHistories).toHaveBeenCalledWith(['h1', 'h2', 'h3'], 4_000, 10_000, undefined, undefined);
        await expect(harness.invoke({ historyIds: ['h9'] })).rejects.toThrow('No WLAN optimization run h9');
    });
});
