import { describe, expect, it, vi } from 'vitest';

import { registerSetRoamingSettingTool } from '../../src/tools/setRoamingSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setRoamingSetting', () => {
    it('previews, then sends the change merged over the current section and verifies it', async () => {
        let state = { roaming: { fastRoamingEnable: true, aiRoamingEnable: false, dualBand11kReportEnable: true } };
        const fake = {
            getRoamingSetting: vi.fn(async () => state),
            setRoamingSetting: vi.fn((body: typeof state) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetRoamingSettingTool, fake);
        await expect(harness.invoke({ roaming: { aiRoamingEnable: true } })).resolves.toMatchObject({ status: 'planned' });
        expect(fake.setRoamingSetting).not.toHaveBeenCalled();
        await expect(harness.invoke({ roaming: { aiRoamingEnable: true }, siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.setRoamingSetting).toHaveBeenCalledWith(
            { roaming: { fastRoamingEnable: true, aiRoamingEnable: true, dualBand11kReportEnable: true } },
            's1',
            undefined
        );
        expect(harness.schema().safeParse({ roaming: {} }).success).toBe(false);
        expect(harness.schema().safeParse({ roaming: { forceDisassociationEnable: true } }).success).toBe(false);
    });
});
