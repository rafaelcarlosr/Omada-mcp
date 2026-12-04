import { inflateRawSync } from 'node:zlib';

export interface ZipEntry {
    name: string;
    content: Buffer;
}

export interface ZipLimits {
    /** Most entries read from one archive. */
    maxEntries?: number;
    /** Most uncompressed bytes across all entries. */
    maxTotalBytes?: number;
}

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
const STORED = 0;
const DEFLATED = 8;

/** True when the buffer starts with a ZIP local file header ("PK\x03\x04"). */
export function isZip(buffer: Buffer): boolean {
    return buffer.length >= 4 && buffer.readUInt32LE(0) === LOCAL_SIGNATURE;
}

/**
 * Read the files of a small ZIP archive (controller exports). Sizes come from the central directory,
 * so archives written with data descriptors are read correctly. Only stored and deflated entries are
 * supported; entry count and total uncompressed size are capped so a hostile archive cannot exhaust memory.
 */
export function readZipEntries(buffer: Buffer, limits: ZipLimits = {}): ZipEntry[] {
    const maxEntries = limits.maxEntries ?? 100;
    const maxTotalBytes = limits.maxTotalBytes ?? 5 * 1024 * 1024;
    const eocd = findEndOfCentralDirectory(buffer);
    const count = buffer.readUInt16LE(eocd + 10);
    if (count > maxEntries) throw new Error(`The ZIP archive has ${count} entries; at most ${maxEntries} are read.`);
    let offset = buffer.readUInt32LE(eocd + 16);
    let total = 0;
    const entries: ZipEntry[] = [];
    for (let index = 0; index < count; index += 1) {
        if (offset + 46 > buffer.length || buffer.readUInt32LE(offset) !== CENTRAL_SIGNATURE) {
            throw new Error('The ZIP archive has a malformed central directory.');
        }
        const method = buffer.readUInt16LE(offset + 10);
        const compressedSize = buffer.readUInt32LE(offset + 20);
        const size = buffer.readUInt32LE(offset + 24);
        const nameLength = buffer.readUInt16LE(offset + 28);
        const skip = nameLength + buffer.readUInt16LE(offset + 30) + buffer.readUInt16LE(offset + 32);
        const localOffset = buffer.readUInt32LE(offset + 42);
        const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString('utf8');
        offset += 46 + skip;
        total += size;
        if (total > maxTotalBytes) throw new Error(`The ZIP archive expands past ${maxTotalBytes} bytes.`);
        if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
            throw new Error(`The ZIP entry ${name} has a malformed local header.`);
        }
        const dataStart = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
        if (dataStart + compressedSize > buffer.length) throw new Error(`The ZIP entry ${name} is truncated.`);
        const data = buffer.subarray(dataStart, dataStart + compressedSize);
        let content: Buffer;
        if (method === STORED) content = Buffer.from(data);
        else if (method === DEFLATED) content = inflateRawSync(data, { maxOutputLength: Math.max(size, 1) });
        else throw new Error(`The ZIP entry ${name} uses unsupported compression method ${method}.`);
        if (content.length !== size) throw new Error(`The ZIP entry ${name} does not match its recorded size.`);
        entries.push({ name, content });
    }
    return entries;
}

function findEndOfCentralDirectory(buffer: Buffer): number {
    // The record is 22 bytes plus a comment of at most 65535 bytes.
    for (let offset = buffer.length - 22; offset >= Math.max(0, buffer.length - 22 - 0xffff); offset -= 1) {
        if (buffer.readUInt32LE(offset) === EOCD_SIGNATURE) return offset;
    }
    throw new Error('The data is not a ZIP archive.');
}
