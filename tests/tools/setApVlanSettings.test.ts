import { describe, expect, it, vi } from 'vitest';

import { registerSetApVlanSettingsTool } from '../../src/tools/setApVlanSettings.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApVlanSettings', () => {
    it('previews, then applies once and verifies the VLAN by readback', async () => {
        let state: Record<string, unknown> = { mvlanSetting: { mode: 0 } };
        const fake = {
            getApVlanSettings: vi.fn(async () => state),
            setApVlanSettings: vi.fn((_mac: string, body: Record<string, unknown>) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetApVlanSettingsTool, fake);
        const payload = { mvlanSetting: { mode: 1, lanNetworkId: 'n1' } };
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload })).resolves.toMatchObject({ status: 'planned' });
        expect(fake.setApVlanSettings).not.toHaveBeenCalled();
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload, siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.setApVlanSettings).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', payload, 's1', undefined);
    });
});
