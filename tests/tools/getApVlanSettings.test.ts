import { describe, expect, it, vi } from 'vitest';

import { registerGetApVlanSettingsTool } from '../../src/tools/getApVlanSettings.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApVlanSettings', () => {
    it('reads the AP setting', async () => {
        const fake = { getApVlanSettings: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApVlanSettingsTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getApVlanSettings).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 's1', undefined);
    });
});
