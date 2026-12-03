import { describe, expect, it, vi } from 'vitest';

import { registerUploadClientCertFileTool } from '../../src/tools/uploadClientCertFile.js';
import { toolHarness } from '../helpers/toolHarness.js';

const PEM = '-----BEGIN CERTIFICATE-----\nMIIB\n-----END CERTIFICATE-----';

describe('tools/uploadClientCertFile', () => {
    function setup() {
        const fake = {
            readUploadFile: vi.fn().mockResolvedValue({ fileName: 'disk.pem', content: Buffer.from('DISK') }),
            uploadCertProfileFile: vi.fn().mockResolvedValue({ clientCertFileId: 'f1' }),
        };
        return { fake, harness: toolHarness(registerUploadClientCertFileTool, fake) };
    }

    it('previews inline content by name, size and MD5, then uploads once', async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ content: PEM, fileName: 'ca.pem' })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { fileName: 'ca.pem', bytes: PEM.length + 1, md5: expect.stringMatching(/^[0-9a-f]{32}$/) } },
        });
        expect(fake.uploadCertProfileFile).not.toHaveBeenCalled();
        await expect(harness.invoke({ content: PEM, fileName: 'ca.pem', siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'submitted',
            result: { applied: { clientCertFileId: 'f1' } },
        });
        expect(fake.uploadCertProfileFile).toHaveBeenCalledWith(
            'client-cert',
            { fileName: 'ca.pem', content: Buffer.from(`${PEM}\n`) },
            's1',
            undefined
        );
    });

    it('reads a file from the upload directory instead', async () => {
        const { fake, harness } = setup();
        await harness.invoke({ path: 'certs/disk.pem', dryRun: false });
        expect(fake.readUploadFile).toHaveBeenCalledWith('certs/disk.pem');
        expect(fake.uploadCertProfileFile).toHaveBeenCalledWith(
            'client-cert',
            { fileName: 'disk.pem', content: Buffer.from('DISK') },
            undefined,
            undefined
        );
    });

    it('needs exactly one source and a file name for inline content', async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({})).rejects.toThrow('Give either content');
        await expect(harness.invoke({ content: PEM, path: 'a.pem' })).rejects.toThrow('Give either content');
        await expect(harness.invoke({ content: PEM })).rejects.toThrow('fileName is required');
        await expect(harness.invoke({ content: '-----BEGIN PRIVATE KEY-----\nAA\n-----END PRIVATE KEY-----', fileName: 'k.pem' })).rejects.toThrow(
            'private key'
        );
        expect(fake.uploadCertProfileFile).not.toHaveBeenCalled();
    });
});
