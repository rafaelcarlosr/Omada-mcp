import { describe, expect, it, vi } from 'vitest';

import { registerRemoveRfPlanningExcludedApsTool } from '../../src/tools/removeRfPlanningExcludedAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

const AP1 = 'AA-BB-CC-DD-EE-01';
const AP2 = 'AA-BB-CC-DD-EE-02';

describe('tools/removeRfPlanningExcludedAps', () => {
    it('previews, removes only excluded APs and verifies they are gone', async () => {
        let excluded = [AP1];
        const fake = {
            listRfPlanningExcludedAps: vi.fn(async () => excluded.map((mac) => ({ mac }))),
            removeRfPlanningExcludedAps: vi.fn((macs: string[]) => {
                excluded = excluded.filter((mac) => !macs.includes(mac));
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerRemoveRfPlanningExcludedApsTool, fake);
        await expect(harness.invoke({ apMacs: [AP1, AP2] })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { remove: [AP1], notExcluded: [AP2] } },
        });
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:01', AP2], siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.removeRfPlanningExcludedAps).toHaveBeenCalledWith([AP1], 's1', undefined);
        await expect(harness.invoke({ apMacs: [AP1], dryRun: false })).resolves.toMatchObject({ result: { noOp: true } });
        expect(fake.removeRfPlanningExcludedAps).toHaveBeenCalledTimes(1);
    });
});
