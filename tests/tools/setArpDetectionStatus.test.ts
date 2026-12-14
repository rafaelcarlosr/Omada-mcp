import { describe, expect, it, vi } from 'vitest';

import { registerSetArpDetectionStatusTool } from '../../src/tools/setArpDetectionStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setArpDetectionStatus', () => {
    it('previews with a warning when enabling, then applies once and verifies', async () => {
        let state = { arpDetectEnable: false, snoopForEntryEnable: true };
        const fake = {
            getArpDetectionStatus: vi.fn(async () => state),
            setArpDetectionStatus: vi.fn((body: Partial<typeof state>) => {
                state = { ...state, ...body };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetArpDetectionStatusTool, fake);
        await expect(harness.invoke({ payload: { arpDetectEnable: true } })).resolves.toMatchObject({
            status: 'planned',
            result: { warnings: [expect.stringContaining('ARP')] },
        });
        await expect(harness.invoke({ payload: { snoopForEntryEnable: false }, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setArpDetectionStatus).toHaveBeenCalledWith({ snoopForEntryEnable: false }, undefined, undefined);
        expect(harness.schema().safeParse({ payload: {} }).success).toBe(false);
    });
});
