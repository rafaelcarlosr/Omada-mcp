import { describe, expect, it, vi } from 'vitest';

import { registerSetApsVlanSettingsTool } from '../../src/tools/setApsVlanSettings.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApsVlanSettings', () => {
    it('previews each AP, then sends one batch with dashed MACs and verifies each AP', async () => {
        const fake = {
            getApVlanSettings: vi.fn().mockResolvedValue({ mvlanSetting: { mode: 0 } }),
            setApsVlanSettings: vi.fn().mockResolvedValue({ configResultList: [] }),
        };
        const harness = toolHarness(registerSetApsVlanSettingsTool, fake);
        const payload = { mvlanSetting: { mode: 0 } };
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:01'], payload })).resolves.toMatchObject({ status: 'planned' });
        expect(fake.setApsVlanSettings).not.toHaveBeenCalled();
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:01'], payload, siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.setApsVlanSettings).toHaveBeenCalledWith({ ...payload, apMacList: ['AA-BB-CC-DD-EE-01'] }, 's1', undefined);
        expect(fake.getApVlanSettings).toHaveBeenLastCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
