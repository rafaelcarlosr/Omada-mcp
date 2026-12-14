import { describe, expect, it, vi } from 'vitest';

import { registerGetSiteSettingUsageTool } from '../../src/tools/getSiteSettingUsage.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSiteSettingUsage', () => {
    it('reads the site state', async () => {
        const fake = { getSiteSettingUsage: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetSiteSettingUsageTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.getSiteSettingUsage).toHaveBeenCalledWith('s1', undefined);
    });
});
