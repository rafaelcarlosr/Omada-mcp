import { describe, expect, it, vi } from 'vitest';

import { registerListRemoteSitesTool } from '../../src/tools/listRemoteSites.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listRemoteSites', () => {
    it('reads the site state', async () => {
        const fake = { listRemoteSites: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListRemoteSitesTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.listRemoteSites).toHaveBeenCalledWith('s1', undefined);
    });
});
