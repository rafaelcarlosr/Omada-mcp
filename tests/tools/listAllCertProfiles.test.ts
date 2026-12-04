import { describe, expect, it, vi } from 'vitest';

import { registerListAllCertProfilesTool } from '../../src/tools/listAllCertProfiles.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listAllCertProfiles', () => {
    it('lists every certificate profile', async () => {
        const fake = { listAllCertProfiles: vi.fn().mockResolvedValue([{ id: 'c1' }]) };
        await expect(toolHarness(registerListAllCertProfilesTool, fake).invoke({ siteId: 's1' })).resolves.toEqual([{ id: 'c1' }]);
        expect(fake.listAllCertProfiles).toHaveBeenCalledWith('s1', undefined);
    });
});
