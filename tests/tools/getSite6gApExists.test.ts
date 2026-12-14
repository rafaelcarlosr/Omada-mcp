import { describe, expect, it, vi } from 'vitest';

import { registerGetSite6gApExistsTool } from '../../src/tools/getSite6gApExists.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSite6gApExists', () => {
    it('reads the site state', async () => {
        const fake = { getSite6gApExists: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetSite6gApExistsTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.getSite6gApExists).toHaveBeenCalledWith('s1', undefined);
    });
});
