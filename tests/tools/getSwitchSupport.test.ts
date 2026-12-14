import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchSupportTool } from '../../src/tools/getSwitchSupport.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchSupport', () => {
    it('reads the site state', async () => {
        const fake = { getSwitchSupport: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetSwitchSupportTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.getSwitchSupport).toHaveBeenCalledWith('s1', undefined);
    });
});
