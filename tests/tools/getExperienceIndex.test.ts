import { describe, expect, it, vi } from 'vitest';

import { registerGetExperienceIndexTool } from '../../src/tools/getExperienceIndex.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getExperienceIndex', () => {
    it('reads the site state', async () => {
        const fake = { getExperienceIndex: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetExperienceIndexTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.getExperienceIndex).toHaveBeenCalledWith('s1', undefined);
    });
});
