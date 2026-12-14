import { describe, expect, it, vi } from 'vitest';

import { registerDeleteDeviceTagTool } from '../../src/tools/deleteDeviceTag.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteDeviceTag', () => {
    it('lists the devices that lose the tag, then deletes once and verifies', async () => {
        let tags = [{ tagId: 't1', name: 'lab' }];
        const fake = {
            getDeviceTagList: vi.fn(async () => tags),
            listDevices: vi.fn(async () => [{ mac: 'AA-BB-CC-DD-EE-01', tagName: 'core, lab' }, { mac: 'AA-BB-CC-DD-EE-02' }]),
            deleteDeviceTag: vi.fn(() => {
                tags = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteDeviceTagTool, fake);
        const preview = await harness.invoke({ tagId: 't1' });
        expect(JSON.stringify(preview)).toContain('These devices lose the tag: AA-BB-CC-DD-EE-01.');
        await expect(harness.invoke({ tagId: 't1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteDeviceTag).toHaveBeenCalledTimes(1);
    });

    it('refuses an unknown tag without reading devices', async () => {
        const fake = { getDeviceTagList: vi.fn(async () => []), listDevices: vi.fn(), deleteDeviceTag: vi.fn() };
        await expect(toolHarness(registerDeleteDeviceTagTool, fake).invoke({ tagId: 't9', dryRun: false })).rejects.toThrow('No device tag');
        expect(fake.listDevices).not.toHaveBeenCalled();
        expect(fake.deleteDeviceTag).not.toHaveBeenCalled();
    });
});
