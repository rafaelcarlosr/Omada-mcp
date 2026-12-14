import { describe, expect, it, vi } from 'vitest';

import { registerCreateDeviceTagTool } from '../../src/tools/createDeviceTag.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createDeviceTag', () => {
    it('previews, then creates once and verifies', async () => {
        const tags: Record<string, unknown>[] = [];
        const fake = {
            getDeviceTagList: vi.fn(async () => tags),
            createDeviceTag: vi.fn((name: string) => {
                tags.push({ tagId: 't1', name });
                return Promise.resolve({ tagId: 't1', name });
            }),
        };
        const harness = toolHarness(registerCreateDeviceTagTool, fake);
        await expect(harness.invoke({ name: 'lab' })).resolves.toMatchObject({ status: 'planned' });
        expect(fake.createDeviceTag).not.toHaveBeenCalled();
        await expect(harness.invoke({ name: 'lab', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createDeviceTag).toHaveBeenCalledTimes(1);
        await expect(harness.invoke({ name: 'lab' })).rejects.toThrow();
    });
});
