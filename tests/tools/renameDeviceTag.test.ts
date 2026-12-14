import { describe, expect, it, vi } from 'vitest';

import { registerRenameDeviceTagTool } from '../../src/tools/renameDeviceTag.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/renameDeviceTag', () => {
    it('previews, renames once and verifies; unknown ids are refused', async () => {
        const tags = [{ tagId: 't1', name: 'lab' }];
        const fake = {
            getDeviceTagList: vi.fn(async () => tags),
            renameDeviceTag: vi.fn((_id: string, name: string) => {
                tags[0] = { tagId: 't1', name };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerRenameDeviceTagTool, fake);
        await expect(harness.invoke({ tagId: 't1', name: 'core' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ tagId: 't1', name: 'core', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.renameDeviceTag).toHaveBeenCalledWith('t1', 'core', undefined, undefined);
        await expect(harness.invoke({ tagId: 'zz', name: 'x' })).rejects.toThrow('No device tag');
    });
});
