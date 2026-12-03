import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { assertUploadFileName, decodeInlineCertificate, describeUploadFile, readUploadFile } from '../../src/utils/uploadFile.js';

const PEM = '-----BEGIN CERTIFICATE-----\nMIIBszCCAVmgAwIBAgIU\n-----END CERTIFICATE-----';

describe('utils/uploadFile', () => {
    let root: string;
    let dir: string;

    beforeAll(async () => {
        root = await mkdtemp(join(tmpdir(), 'omada-upload-'));
        dir = join(root, 'uploads');
        await mkdir(join(dir, 'keys'), { recursive: true });
        await writeFile(join(dir, 'keys', 'client.key'), 'KEY');
        await writeFile(join(dir, 'empty.key'), '');
        await writeFile(join(dir, 'big.key'), Buffer.alloc(10 * 1024));
        await writeFile(join(dir, 'bad name.key'), 'KEY');
        await writeFile(join(root, 'outside.key'), 'SECRET');
        await symlink(join(root, 'outside.key'), join(dir, 'escape.key'));
    });

    afterAll(async () => {
        await rm(root, { recursive: true, force: true });
    });

    it('reads a regular file inside the upload directory', async () => {
        const file = await readUploadFile(dir, 'keys/client.key');
        expect(file).toEqual({ fileName: 'client.key', content: Buffer.from('KEY') });
        // md5 of "KEY"
        expect(describeUploadFile(file)).toEqual({ fileName: 'client.key', bytes: 3, md5: '3b5949e0c26b87767a4752a276de9570' });
    });

    it('refuses uploads when no directory is configured', async () => {
        await expect(readUploadFile(undefined, 'client.key')).rejects.toThrow('set OMADA_UPLOAD_DIR');
    });

    it('refuses absolute paths, parent segments and symlinks leaving the directory', async () => {
        await expect(readUploadFile(dir, join(root, 'outside.key'))).rejects.toThrow('relative to OMADA_UPLOAD_DIR');
        await expect(readUploadFile(dir, '../outside.key')).rejects.toThrow('relative to OMADA_UPLOAD_DIR');
        await expect(readUploadFile(dir, 'escape.key')).rejects.toThrow('resolves outside OMADA_UPLOAD_DIR');
        await expect(readUploadFile(dir, '.')).rejects.toThrow('resolves outside OMADA_UPLOAD_DIR');
    });

    it('refuses missing, non-regular, empty, oversized and badly named files', async () => {
        await expect(readUploadFile(dir, 'missing.key')).rejects.toThrow('No file "missing.key"');
        await expect(readUploadFile(dir, 'keys')).rejects.toThrow('not a regular file');
        await expect(readUploadFile(dir, 'empty.key')).rejects.toThrow('empty');
        await expect(readUploadFile(dir, 'big.key')).rejects.toThrow('under 10 KB');
        await expect(readUploadFile(dir, 'bad name.key')).rejects.toThrow('fileName must be');
    });

    it('decodes PEM certificates and base64 DER, refusing private keys and junk', () => {
        expect(decodeInlineCertificate(`  ${PEM}  `, 'ca.pem')).toEqual({ fileName: 'ca.pem', content: Buffer.from(`${PEM}\n`) });
        expect(decodeInlineCertificate('-----BEGIN TRUSTED CERTIFICATE-----\nAA\n-----END TRUSTED CERTIFICATE-----', 'ca.crt').fileName).toBe(
            'ca.crt'
        );
        expect(decodeInlineCertificate('AQID\nBA==', 'ca.der').content).toEqual(Buffer.from([1, 2, 3, 4]));
        expect(() => decodeInlineCertificate('-----BEGIN RSA PRIVATE KEY-----\nAA\n-----END RSA PRIVATE KEY-----', 'k.pem')).toThrow(
            'uploadClientPrivateKeyFile'
        );
        expect(() => decodeInlineCertificate('-----BEGIN PUBLIC KEY-----\nAA\n-----END PUBLIC KEY-----', 'k.pem')).toThrow('CERTIFICATE block');
        expect(() => decodeInlineCertificate('not base64!', 'ca.der')).toThrow('PEM text or the base64');
        expect(() => decodeInlineCertificate('QUJD', '../ca.der')).toThrow('fileName must be');
        expect(() => decodeInlineCertificate(Buffer.alloc(10 * 1024).toString('base64'), 'ca.der')).toThrow('under 10 KB');
    });

    it('accepts plain file names only', () => {
        expect(() => assertUploadFileName('ca-1.pem')).not.toThrow();
        expect(() => assertUploadFileName('.hidden')).toThrow();
        expect(() => assertUploadFileName('a/b.pem')).toThrow();
    });
});
