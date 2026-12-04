import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchStaticRoutesTool } from '../../src/tools/listSwitchStaticRoutes.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchStaticRoutes', () => {
    it('returns what the controller reports', async () => {
        const fake = { listSwitchStaticRoutes: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListSwitchStaticRoutesTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listSwitchStaticRoutes).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
