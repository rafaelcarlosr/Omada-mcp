import { createHash } from 'node:crypto';
import { lstat, readFile, realpath } from 'node:fs/promises';
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';

/** A file ready to send as one multipart part. */
export interface UploadFile {
    fileName: string;
    content: Buffer;
}

/** The controller refuses certificate files of 10 KB or more (-33796). */
export const MAX_CERT_FILE_BYTES = 10 * 1024;

const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export function assertUploadFileName(fileName: string): void {
    if (!FILE_NAME.test(fileName)) {
        throw new Error('fileName must be 1-64 letters, digits, dots, dashes or underscores, starting with a letter or digit.');
    }
}

function assertSize(bytes: number): void {
    if (bytes === 0) throw new Error('The file is empty.');
    if (bytes >= MAX_CERT_FILE_BYTES) throw new Error(`The file is ${bytes} bytes; the controller accepts certificate files under 10 KB.`);
}

/**
 * Decode inline certificate content: PEM text is sent as is; anything else must be base64 (DER).
 * Never use this for private keys, which must not pass through tool arguments.
 */
export function decodeInlineCertificate(content: string, fileName: string): UploadFile {
    assertUploadFileName(fileName);
    const text = content.trim();
    let bytes: Buffer;
    if (text.startsWith('-----BEGIN ')) {
        if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) {
            throw new Error('This content holds a private key. Upload private keys with uploadClientPrivateKeyFile from OMADA_UPLOAD_DIR instead.');
        }
        if (!/-----BEGIN (TRUSTED )?CERTIFICATE-----/.test(text)) throw new Error('PEM content must contain a CERTIFICATE block.');
        bytes = Buffer.from(`${text}\n`, 'utf8');
    } else {
        const compact = text.replace(/\s+/g, '');
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(compact) || compact.length % 4 !== 0) {
            throw new Error('content must be PEM text or the base64 encoding of a DER certificate.');
        }
        bytes = Buffer.from(compact, 'base64');
    }
    assertSize(bytes.length);
    return { fileName, content: bytes };
}

/**
 * Read a file the operator placed in OMADA_UPLOAD_DIR. The path is relative to that directory; absolute
 * paths, parent references and symlinks resolving outside it are refused, so a tool call cannot read
 * arbitrary files from the server host.
 */
export async function readUploadFile(uploadDir: string | undefined, path: string): Promise<UploadFile> {
    if (!uploadDir) {
        throw new Error('File uploads are disabled: set OMADA_UPLOAD_DIR to a directory holding the files to upload. No request was sent.');
    }
    if (isAbsolute(path) || path.split(/[\\/]/).includes('..')) {
        throw new Error('path must be relative to OMADA_UPLOAD_DIR without ".." segments. No request was sent.');
    }
    const root = await realpath(uploadDir);
    let target: string;
    try {
        target = await realpath(resolve(root, path));
    } catch {
        throw new Error(`No file "${path}" exists in OMADA_UPLOAD_DIR. No request was sent.`);
    }
    const inside = relative(root, target);
    if (inside === '' || inside.startsWith(`..${sep}`) || inside === '..' || isAbsolute(inside)) {
        throw new Error('path resolves outside OMADA_UPLOAD_DIR. No request was sent.');
    }
    const info = await lstat(target);
    if (!info.isFile()) throw new Error(`"${path}" is not a regular file. No request was sent.`);
    assertSize(info.size);
    const fileName = basename(target);
    assertUploadFileName(fileName);
    return { fileName, content: await readFile(target) };
}

/** Evidence for previews and results: never the content itself. */
export function describeUploadFile(file: UploadFile): { fileName: string; bytes: number; md5: string } {
    return { fileName: file.fileName, bytes: file.content.length, md5: createHash('md5').update(file.content).digest('hex') };
}
