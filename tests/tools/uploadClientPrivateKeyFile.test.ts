import { describe, expect, it, vi } from 'vitest';

import { registerUploadClientPrivateKeyFileTool } from '../../src/tools/uploadClientPrivateKeyFile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/uploadClientPrivateKeyFile', () => {
    it('previews the key file without its content, then uploads once', async () => {
        const key = { fileName: 'client.key', content: Buffer.from('SECRET-KEY') };
        const fake = {
            readUploadFile: vi.fn().mockResolvedValue(key),
            uploadCertProfileFile: vi.fn().mockResolvedValue({ privateKeyFileId: 'k1' }),
        };
        const harness = toolHarness(registerUploadClientPrivateKeyFileTool, fake);
        const preview = await harness.invoke({ path: 'client.key' });
        expect(preview).toMatchObject({ status: 'planned', result: { target: { fileName: 'client.key', bytes: 10 } } });
        expect(JSON.stringify(preview)).not.toContain('SECRET-KEY');
        expect(fake.uploadCertProfileFile).not.toHaveBeenCalled();
        await expect(harness.invoke({ path: 'client.key', siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'submitted',
            result: { applied: { privateKeyFileId: 'k1' } },
        });
        expect(fake.uploadCertProfileFile).toHaveBeenCalledWith('client-private-key', key, 's1', undefined);
    });

    it('refuses when the upload directory refuses the path', async () => {
        const fake = {
            readUploadFile: vi.fn().mockRejectedValue(new Error('File uploads are disabled')),
            uploadCertProfileFile: vi.fn(),
        };
        const harness = toolHarness(registerUploadClientPrivateKeyFileTool, fake);
        await expect(harness.invoke({ path: 'client.key', dryRun: false })).rejects.toThrow('File uploads are disabled');
        expect(fake.uploadCertProfileFile).not.toHaveBeenCalled();
        expect(harness.schema().safeParse({ content: 'x' }).success).toBe(false);
    });
});
