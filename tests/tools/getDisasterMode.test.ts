import { describe, expect, it, vi } from 'vitest';

import { registerGetDisasterModeTool } from '../../src/tools/getDisasterMode.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDisasterMode', () => {
    it('reads the site state', async () => {
        const fake = { getDisasterMode: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetDisasterModeTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.getDisasterMode).toHaveBeenCalledWith('s1', undefined);
    });
});
