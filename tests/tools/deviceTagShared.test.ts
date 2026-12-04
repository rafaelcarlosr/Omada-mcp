import { describe, expect, it, vi } from 'vitest';

import { deviceTagNames, deviceTagSpec, readDeviceTags } from '../../src/tools/deviceTagShared.js';

describe('tools/deviceTagShared', () => {
    it('splits, trims and sorts the comma-separated tagName', () => {
        expect(deviceTagNames({ tagName: 'lab, core ,' })).toEqual(['core', 'lab']);
        expect(deviceTagNames({ tagName: '  ' })).toEqual([]);
        expect(deviceTagNames({})).toEqual([]);
    });

    it('reads the tags of chosen devices, matching MACs in either notation', async () => {
        const client = { listDevices: vi.fn().mockResolvedValue([{ mac: 'aa:bb:cc:dd:ee:01', tagName: 'lab' }, { mac: 42 }]) };
        await expect(readDeviceTags(client as never, ['AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02'], 's1', undefined)).resolves.toEqual({
            'AA-BB-CC-DD-EE-01': ['lab'],
            'AA-BB-CC-DD-EE-02': undefined,
        });
        expect(client.listDevices).toHaveBeenCalledWith('s1', undefined);
    });

    it('describes tags keyed by tagId and unique by name', async () => {
        const client = { getDeviceTagList: vi.fn().mockResolvedValue([]) };
        const spec = deviceTagSpec(client as never, 's1', undefined);
        expect(spec).toMatchObject({ label: 'device tag', idKeys: ['tagId'], nameKey: 'name' });
        await expect(spec.list()).resolves.toEqual([]);
        expect(client.getDeviceTagList).toHaveBeenCalledWith('s1', undefined);
    });
});
