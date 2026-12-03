import { describe, expect, it, vi } from 'vitest';

import { registerGetCertProfileTool } from '../../src/tools/getCertProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getCertProfile', () => {
    it('reads the parsed certificate of one profile', async () => {
        const fake = { getCertProfile: vi.fn().mockResolvedValue({ issuer: 'CN=ca', rsaKeySize: '2048' }) };
        const harness = toolHarness(registerGetCertProfileTool, fake);
        await expect(harness.invoke({ certId: 'c1', siteId: 's1' })).resolves.toEqual({ issuer: 'CN=ca', rsaKeySize: '2048' });
        expect(fake.getCertProfile).toHaveBeenCalledWith('c1', 's1', undefined);
        expect(harness.schema().safeParse({ certId: ' ' }).success).toBe(false);
    });
});
