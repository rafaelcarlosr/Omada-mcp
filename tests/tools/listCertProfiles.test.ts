import { describe, expect, it, vi } from 'vitest';

import { registerListCertProfilesTool } from '../../src/tools/listCertProfiles.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listCertProfiles', () => {
    it('lists certificate profiles, optionally by type', async () => {
        const fake = { listCertProfiles: vi.fn().mockResolvedValue([{ id: 'c1', name: 'corp-ca', type: 0 }]) };
        const harness = toolHarness(registerListCertProfilesTool, fake);
        await expect(harness.invoke()).resolves.toEqual([{ id: 'c1', name: 'corp-ca', type: 0 }]);
        expect(fake.listCertProfiles).toHaveBeenLastCalledWith(undefined, undefined, undefined);
        await harness.invoke({ type: 1, siteId: 's1' });
        expect(fake.listCertProfiles).toHaveBeenLastCalledWith(1, 's1', undefined);
        expect(harness.schema().safeParse({ type: 2 }).success).toBe(false);
    });
});
