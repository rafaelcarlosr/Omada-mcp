import { describe, expect, it, vi } from 'vitest';

import { registerDeleteSwitchVrfTool } from '../../src/tools/deleteSwitchVrf.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteSwitchVrf', () => {
    it('previews, then deletes once and verifies it is gone', async () => {
        let vrfs: Record<string, unknown>[] = [{ id: 'v1', vrf: 'LAB' }];
        const fake = {
            listSwitchVrfs: vi.fn(async () => vrfs),
            deleteSwitchVrf: vi.fn(() => {
                vrfs = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteSwitchVrfTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrfId: 'v1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrfId: 'v1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteSwitchVrf).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'v1', undefined, undefined);
    });
});
