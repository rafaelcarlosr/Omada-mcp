import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';

import { isZip, readZipEntries } from '../../src/utils/zip.js';

interface Spec {
    name: string;
    text: string;
    method?: number;
    /** Overrides the size recorded in the central directory. */
    size?: number;
}

/** Builds a ZIP the way the controller does: data descriptor flag set, sizes only in the central directory. */
function zip(specs: Spec[], comment = ''): Buffer {
    const locals: Buffer[] = [];
    const centrals: Buffer[] = [];
    let offset = 0;
    for (const spec of specs) {
        const name = Buffer.from(spec.name);
        const raw = Buffer.from(spec.text);
        const method = spec.method ?? 8;
        const data = method === 8 ? deflateRawSync(raw) : raw;
        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(0x0808, 6);
        local.writeUInt16LE(method, 8);
        local.writeUInt16LE(name.length, 26);
        locals.push(local, name, data);
        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(method, 10);
        central.writeUInt32LE(data.length, 20);
        central.writeUInt32LE(spec.size ?? raw.length, 24);
        central.writeUInt16LE(name.length, 28);
        central.writeUInt32LE(offset, 42);
        centrals.push(central, name);
        offset += 30 + name.length + data.length;
    }
    const directory = Buffer.concat(centrals);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(specs.length, 8);
    end.writeUInt16LE(specs.length, 10);
    end.writeUInt32LE(directory.length, 12);
    end.writeUInt32LE(offset, 16);
    end.writeUInt16LE(Buffer.byteLength(comment), 20);
    return Buffer.concat([...locals, directory, end, Buffer.from(comment)]);
}

describe('utils/zip', () => {
    it('reads deflated and stored entries using central directory sizes', () => {
        const archive = zip(
            [
                { name: 'a.csv', text: 'TIME,APs\n"2026",1\n' },
                { name: 'b.csv', text: 'plain', method: 0 },
            ],
            'note'
        );
        expect(isZip(archive)).toBe(true);
        expect(readZipEntries(archive).map((entry) => [entry.name, entry.content.toString()])).toEqual([
            ['a.csv', 'TIME,APs\n"2026",1\n'],
            ['b.csv', 'plain'],
        ]);
        expect(readZipEntries(zip([]))).toEqual([]);
    });

    it('recognises only ZIP data', () => {
        expect(isZip(Buffer.from('{"errorCode":-1}'))).toBe(false);
        expect(isZip(Buffer.from('PK'))).toBe(false);
        expect(() => readZipEntries(Buffer.from('not a zip archive at all, just some text'))).toThrow('not a ZIP archive');
    });

    it('enforces entry and size limits', () => {
        expect(() =>
            readZipEntries(
                zip([
                    { name: 'a', text: 'x' },
                    { name: 'b', text: 'y' },
                ]),
                { maxEntries: 1 }
            )
        ).toThrow('2 entries');
        expect(() => readZipEntries(zip([{ name: 'a', text: 'abcdef' }]), { maxTotalBytes: 3 })).toThrow('expands past 3 bytes');
        expect(() => readZipEntries(zip([{ name: 'a', text: 'abcdef', size: 2 }]))).toThrow();
        expect(() => readZipEntries(zip([{ name: 'a', text: 'abc', method: 0, size: 9 }]))).toThrow('does not match its recorded size');
    });

    it('refuses malformed archives', () => {
        expect(() => readZipEntries(zip([{ name: 'a', text: 'x', method: 12 }]))).toThrow('unsupported compression method 12');
        const good = zip([{ name: 'a.csv', text: 'hello world' }]);
        const badCentral = Buffer.from(good);
        badCentral.writeUInt32LE(0, good.length - 22 - 51);
        expect(() => readZipEntries(badCentral)).toThrow('malformed central directory');
        const badLocal = Buffer.from(good);
        badLocal.writeUInt32LE(0, 0);
        expect(() => readZipEntries(badLocal)).toThrow('malformed local header');
        const truncated = Buffer.from(good);
        truncated.writeUInt32LE(9999, good.length - 22 - 51 + 20);
        expect(() => readZipEntries(truncated)).toThrow('is truncated');
    });
});
