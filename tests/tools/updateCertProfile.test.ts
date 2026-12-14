import { describe, expect, it, vi } from 'vitest';

import { registerUpdateCertProfileTool } from '../../src/tools/updateCertProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateCertProfile', () => {
    function setup() {
        const profiles: Record<string, Record<string, unknown>> = { c1: { id: 'c1', name: 'corp-ca', type: 0, format: 0, caCertFileId: 'f1' } };
        const fake = {
            listCertProfiles: vi.fn(async () => Object.values(profiles).map((profile) => ({ ...profile }))),
            updateCertProfile: vi.fn((id: string, payload: Record<string, unknown>) => {
                profiles[id] = { id, ...payload };
                return Promise.resolve(undefined);
            }),
        };
        return { fake, harness: toolHarness(registerUpdateCertProfileTool, fake) };
    }

    it('previews the differences, applies once, verifies and skips no-op writes', async () => {
        const { fake, harness } = setup();
        const payload = { name: 'corp-ca-2026', type: 0, format: 0, caCertFileId: 'f2' };
        await expect(harness.invoke({ certId: 'c1', payload })).resolves.toMatchObject({ status: 'planned', result: { alreadyMatches: false } });
        await expect(harness.invoke({ certId: 'c1', payload, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.updateCertProfile).toHaveBeenCalledWith('c1', payload, 's1', undefined);
        await expect(harness.invoke({ certId: 'c1', payload, dryRun: false })).resolves.toMatchObject({ result: { noOp: true } });
        expect(fake.updateCertProfile).toHaveBeenCalledTimes(1);
    });

    it('refuses a type change and unknown profiles before sending', async () => {
        const { fake, harness } = setup();
        await expect(
            harness.invoke({ certId: 'c1', payload: { name: 'x', type: 1, format: 0, clientCertFileId: 'a', privateKeyFileId: 'b' }, dryRun: false })
        ).rejects.toThrow('cannot change type');
        await expect(harness.invoke({ certId: 'nope', payload: { name: 'x', type: 0, format: 0, caCertFileId: 'f' } })).rejects.toThrow(
            'No certificate profile with id "nope"'
        );
        expect(fake.updateCertProfile).not.toHaveBeenCalled();
    });
});
