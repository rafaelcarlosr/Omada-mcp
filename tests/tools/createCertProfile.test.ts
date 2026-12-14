import { describe, expect, it, vi } from 'vitest';

import { OmadaApiError } from '../../src/omadaClient/request.js';
import { registerCreateCertProfileTool } from '../../src/tools/createCertProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createCertProfile', () => {
    function setup() {
        const profiles: Record<string, unknown>[] = [{ id: 'c0', name: 'existing', type: 0, format: 0, caCertFileId: 'f0' }];
        const fake = {
            listCertProfiles: vi.fn(async () => profiles.map((profile) => ({ ...profile }))),
            createCertProfile: vi.fn((payload: Record<string, unknown>) => {
                const { privateKeyPassword: _secret, ...stored } = payload;
                profiles.push({ id: 'c1', ...stored });
                return Promise.resolve('c1');
            }),
        };
        return { fake, harness: toolHarness(registerCreateCertProfileTool, fake) };
    }

    it('previews, creates once and verifies by readback, leaving the key password unverified', async () => {
        const { fake, harness } = setup();
        const payload = { name: 'vpn-client', type: 1, format: 0, clientCertFileId: 'f1', privateKeyFileId: 'k1', privateKeyPassword: 'pw' };
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned', result: { existingCount: 1 } });
        expect(fake.createCertProfile).not.toHaveBeenCalled();
        await expect(harness.invoke({ payload, siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
            result: { createdId: 'c1', notVerifiedFields: ['privateKeyPassword'] },
        });
        expect(fake.createCertProfile).toHaveBeenCalledWith(payload, 's1', undefined);
        expect(fake.listCertProfiles).toHaveBeenCalledWith(undefined, 's1', undefined);
    });

    it('refuses duplicate names, mismatched file ids and controller rejections', async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ payload: { name: 'existing', type: 0, format: 0, caCertFileId: 'f9' }, dryRun: false })).rejects.toThrow(
            'already exists'
        );
        expect(harness.schema().safeParse({ payload: { name: 'x', type: 0, format: 0, privateKeyFileId: 'k' } }).success).toBe(false);
        fake.createCertProfile.mockRejectedValueOnce(new OmadaApiError(-33797, 'cannot parse'));
        await expect(harness.invoke({ payload: { name: 'new', type: 0, format: 0, caCertFileId: 'f9' }, dryRun: false })).rejects.toThrow(
            '(errorCode -33797)'
        );
    });
});
