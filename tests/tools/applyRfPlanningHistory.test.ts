import { describe, expect, it, vi } from 'vitest';

import { registerApplyRfPlanningHistoryTool } from '../../src/tools/applyRfPlanningHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/applyRfPlanningHistory', () => {
    it('previews the per-AP values, applies once and verifies the current config', async () => {
        let detail: Record<string, unknown> = {
            time: 1,
            currentConfig: 1,
            successDevices: 1,
            failDevices: 0,
            data: [{ name: 'ap1', radio2g: { origChan: '1', rcmdChan: '11' } }],
        };
        const fake = {
            getRfPlanningHistory: vi.fn(async () => detail),
            applyRfPlanningHistory: vi.fn((_id: string, config: number) => {
                detail = { ...detail, currentConfig: config };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerApplyRfPlanningHistoryTool, fake);
        await expect(harness.invoke({ historyId: 'h1', appliedConfig: 2 })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { currentConfig: 1, appliedConfig: 2, aps: [{ name: 'ap1' }] } },
        });
        await expect(harness.invoke({ historyId: 'h1', appliedConfig: 2, siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.applyRfPlanningHistory).toHaveBeenCalledWith('h1', 2, 's1', undefined);
        await expect(harness.invoke({ historyId: 'h1', appliedConfig: 2, dryRun: false })).resolves.toMatchObject({ result: { noOp: true } });
        expect(fake.applyRfPlanningHistory).toHaveBeenCalledTimes(1);
    });

    it('refuses a run without detail', async () => {
        const fake = { getRfPlanningHistory: vi.fn().mockResolvedValue(null), applyRfPlanningHistory: vi.fn() };
        await expect(toolHarness(registerApplyRfPlanningHistoryTool, fake).invoke({ historyId: 'h1', appliedConfig: 1 })).rejects.toThrow(
            'returned no detail'
        );
        expect(fake.applyRfPlanningHistory).not.toHaveBeenCalled();
    });
});
