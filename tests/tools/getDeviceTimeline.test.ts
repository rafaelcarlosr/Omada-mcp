import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceTimelineTool } from '../../src/tools/getDeviceTimeline.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceTimeline', () => {
    it('calls getDeviceTimeline', async () => {
        const fake = { getDeviceTimeline: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetDeviceTimelineTool, fake).invoke({ deviceMac: 'aa:bb:cc:dd:ee:01', start: 1, end: 2 })).resolves.toEqual({
            ok: true,
        });
        expect(fake.getDeviceTimeline).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', { start: 1, end: 2 }, undefined, undefined);
    });
});
