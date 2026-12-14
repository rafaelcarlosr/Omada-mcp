import { describe, expect, it, vi } from 'vitest';

import { registerListLanSwitchSettingsTool } from '../../src/tools/listLanSwitchSettings.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listLanSwitchSettings', () => {
    it('calls listLanSwitchSettings', async () => {
        const fake = { listLanSwitchSettings: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListLanSwitchSettingsTool, fake).invoke({})).resolves.toEqual({ ok: true });
        expect(fake.listLanSwitchSettings).toHaveBeenCalledWith(1, 10, undefined, undefined);
    });
});
