import { describe, expect, it, vi } from 'vitest';

import { registerGetRrmSettingTool } from '../../src/tools/getRrmSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getRrmSetting', () => {
    it('returns what the controller reports', async () => {
        const fake = { getRrmSetting: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetRrmSettingTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.getRrmSetting).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.getRrmSetting).toHaveBeenLastCalledWith('s1', undefined);
    });
});
