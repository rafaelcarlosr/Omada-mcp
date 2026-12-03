import { describe, expect, it, vi } from 'vitest';

import { registerDeleteInterferenceDetectionHistoryTool } from '../../src/tools/deleteInterferenceDetectionHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteInterferenceDetectionHistory', () => {
    it('previews, deletes one run once and verifies it is gone', async () => {
        let runs = [{ historyId: 'r1', status: 2 }];
        const fake = {
            listInterferenceDetectionHistory: vi.fn(async () => runs),
            deleteInterferenceDetectionHistory: vi.fn(() => {
                runs = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteInterferenceDetectionHistoryTool, fake);
        await expect(harness.invoke({ historyId: 'r1' })).resolves.toMatchObject({ status: 'planned', result: { before: { historyId: 'r1' } } });
        await expect(harness.invoke({ historyId: 'r1', siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteInterferenceDetectionHistory).toHaveBeenCalledWith('r1', 's1', undefined);
        await expect(harness.invoke({ historyId: 'r1', dryRun: false })).rejects.toThrow('No interference detection run with id "r1"');
    });
});
