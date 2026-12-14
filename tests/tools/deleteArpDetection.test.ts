import { describe, expect, it, vi } from 'vitest';

import { registerDeleteArpDetectionTool } from '../../src/tools/deleteArpDetection.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteArpDetection', () => {
    it('previews the compact entry, then deletes once and verifies it is gone', async () => {
        let entries: Record<string, unknown>[] = [{ id: 'd1', mac: 'm', allPorts: [1] }];
        const fake = {
            listArpDetections: vi.fn(async () => entries),
            deleteArpDetection: vi.fn(() => {
                entries = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteArpDetectionTool, fake);
        const preview = await harness.invoke({ entryId: 'd1' });
        expect(preview).toMatchObject({ status: 'planned' });
        expect((preview.result as { before: Record<string, unknown> }).before).not.toHaveProperty('allPorts');
        await expect(harness.invoke({ entryId: 'd1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteArpDetection).toHaveBeenCalledTimes(1);
    });
});
