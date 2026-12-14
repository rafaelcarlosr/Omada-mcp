import { describe, expect, it, vi } from 'vitest';

import { registerSetDeviceTagsTool } from '../../src/tools/setDeviceTags.js';
import { toolHarness } from '../helpers/toolHarness.js';

const tags = [
    { tagId: 't1', name: 'lab' },
    { tagId: 't2', name: 'core' },
];

describe('tools/setDeviceTags', () => {
    it('previews current tags, applies once and verifies from the device list', async () => {
        const devices: Record<string, unknown>[] = [{ mac: 'AA-BB-CC-DD-EE-01', tagName: 'lab' }, { mac: 'aa:bb:cc:dd:ee:02' }];
        const fake = {
            getDeviceTagList: vi.fn(async () => tags),
            listDevices: vi.fn(async () => devices),
            setDeviceTags: vi.fn(() => {
                for (const device of devices) device.tagName = 'lab, core';
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetDeviceTagsTool, fake);
        const args = { deviceMacs: ['aa:bb:cc:dd:ee:01', 'AA-BB-CC-DD-EE-02'], tagIds: ['t1', 't2', 't1'] };
        await expect(harness.invoke(args)).resolves.toMatchObject({
            status: 'planned',
            result: { before: { 'AA-BB-CC-DD-EE-01': ['lab'], 'AA-BB-CC-DD-EE-02': [] }, planned: { 'AA-BB-CC-DD-EE-01': ['core', 'lab'] } },
        });
        expect(fake.setDeviceTags).not.toHaveBeenCalled();
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setDeviceTags).toHaveBeenCalledWith(
            { macs: ['AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02'], tagIds: ['t1', 't2'] },
            undefined,
            undefined
        );
    });

    it('sends nothing for unknown tags or devices', async () => {
        const fake = { getDeviceTagList: vi.fn(async () => tags), listDevices: vi.fn(async () => []), setDeviceTags: vi.fn() };
        const harness = toolHarness(registerSetDeviceTagsTool, fake);
        await expect(harness.invoke({ deviceMacs: ['AA-BB-CC-DD-EE-01'], tagIds: ['t9'], dryRun: false })).rejects.toThrow(
            'No device tag with id t9'
        );
        await expect(harness.invoke({ deviceMacs: ['AA-BB-CC-DD-EE-01'], tagIds: ['t1'], dryRun: false })).rejects.toThrow(
            'No device AA-BB-CC-DD-EE-01'
        );
        expect(fake.setDeviceTags).not.toHaveBeenCalled();
    });
});
