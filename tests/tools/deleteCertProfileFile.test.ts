import { describe, expect, it, vi } from 'vitest';

import { registerDeleteCertProfileFileTool } from '../../src/tools/deleteCertProfileFile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteCertProfileFile', () => {
    function setup() {
        const fake = {
            listCertProfiles: vi.fn().mockResolvedValue([
                { id: 'c1', name: 'corp-ca', caCertFileId: 'f1' },
                { id: 'c2', name: 'vpn', clientCertFileId: 'f2', privateKeyFileId: 'k2' },
            ]),
            deleteCertProfileFile: vi.fn().mockResolvedValue(undefined),
        };
        return { fake, harness: toolHarness(registerDeleteCertProfileFileTool, fake) };
    }

    it('previews and deletes an unused file once', async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ fileId: 'f9' })).resolves.toMatchObject({ status: 'planned', result: { target: { usedByProfile: false } } });
        await expect(harness.invoke({ fileId: 'f9', siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.deleteCertProfileFile).toHaveBeenCalledWith('f9', 's1', undefined);
    });

    it.each(['f1', 'f2', 'k2'])('refuses file %s, which a profile uses', async (fileId) => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ fileId, dryRun: false })).rejects.toThrow('belongs to certificate profile');
        expect(fake.deleteCertProfileFile).not.toHaveBeenCalled();
    });
});
