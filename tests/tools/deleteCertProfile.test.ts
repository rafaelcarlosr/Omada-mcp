import { describe, expect, it, vi } from 'vitest';

import { registerDeleteCertProfileTool } from '../../src/tools/deleteCertProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteCertProfile', () => {
    it('previews, deletes once and verifies the profile is gone', async () => {
        let profiles = [{ id: 'c1', name: 'corp-ca', type: 0 }];
        const fake = {
            listCertProfiles: vi.fn(async () => profiles),
            deleteCertProfile: vi.fn(() => {
                profiles = [];
                return Promise.resolve('corp-ca');
            }),
        };
        const harness = toolHarness(registerDeleteCertProfileTool, fake);
        await expect(harness.invoke({ certId: 'c1' })).resolves.toMatchObject({ status: 'planned', result: { before: { name: 'corp-ca' } } });
        await expect(harness.invoke({ certId: 'c1', siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteCertProfile).toHaveBeenCalledWith('c1', 's1', undefined);
        // The controller reports success for unknown ids; the tool refuses them first.
        await expect(harness.invoke({ certId: 'c1', dryRun: false })).rejects.toThrow('No certificate profile with id "c1"');
        expect(fake.deleteCertProfile).toHaveBeenCalledTimes(1);
    });
});
