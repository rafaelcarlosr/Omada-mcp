import { describe, expect, it, vi } from 'vitest';

import { registerListAvailableVirtualWansTool } from '../../src/tools/listAvailableVirtualWans.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listAvailableVirtualWans', () => {
    it('reads the site state', async () => {
        const fake = { listAvailableVirtualWans: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListAvailableVirtualWansTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.listAvailableVirtualWans).toHaveBeenCalledWith('s1', undefined);
    });
});
