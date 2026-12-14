import { describe, expect, it, vi } from 'vitest';

import { registerExportRfPlanningHistoryTool } from '../../src/tools/exportRfPlanningHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/exportRfPlanningHistory', () => {
    it('returns the CSV files of the export', async () => {
        const files = [{ name: 'a.csv', csv: 'TIME,APs\n' }];
        const fake = { exportRfPlanningHistory: vi.fn().mockResolvedValue(files) };
        const harness = toolHarness(registerExportRfPlanningHistoryTool, fake);
        await expect(harness.invoke({ start: 1, end: 2 })).resolves.toEqual({ format: 'csv', files });
        expect(fake.exportRfPlanningHistory).toHaveBeenCalledWith({ start: 1, end: 2, historyIds: undefined }, undefined, undefined);
        await harness.invoke({ start: 1, end: 2, historyIds: ['h1'], siteId: 's1' });
        expect(fake.exportRfPlanningHistory).toHaveBeenLastCalledWith({ start: 1, end: 2, historyIds: ['h1'] }, 's1', undefined);
        expect(harness.schema().safeParse({ start: 1, end: 2, historyIds: [] }).success).toBe(false);
    });
});
