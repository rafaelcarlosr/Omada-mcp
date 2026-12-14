import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchesHealthTimelineTool } from '../../src/tools/getSwitchesHealthTimeline.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchesHealthTimeline', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchesHealthTimeline: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchesHealthTimelineTool, fake);
        await expect(harness.invoke({ switchMacs: ['AA-BB-CC-DD-EE-01'], start: 1, end: 2, siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchesHealthTimeline).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], 1, 2, 's1', undefined);
    });
});
