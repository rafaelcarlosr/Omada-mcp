import { describe, expect, it, vi } from 'vitest';

import { registerSetBandSteeringSettingTool } from '../../src/tools/setBandSteeringSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setBandSteeringSetting', () => {
    it('previews, then applies and verifies the mode', async () => {
        let state = { bandSteeringForMultiBand: { mode: 1 } };
        const fake = {
            getBandSteeringSetting: vi.fn(async () => state),
            setBandSteeringSetting: vi.fn((body: typeof state) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetBandSteeringSettingTool, fake);
        await expect(harness.invoke({ mode: 2 })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ mode: 2, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setBandSteeringSetting).toHaveBeenCalledWith({ bandSteeringForMultiBand: { mode: 2 } }, 's1', undefined);
        expect(harness.schema().safeParse({ mode: 3 }).success).toBe(false);
    });
});
