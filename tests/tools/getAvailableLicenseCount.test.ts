import { describe, expect, it, vi } from 'vitest';

import { registerGetAvailableLicenseCountTool } from '../../src/tools/getAvailableLicenseCount.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getAvailableLicenseCount', () => {
    it('calls getAvailableLicenseCount', async () => {
        const fake = { getAvailableLicenseCount: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetAvailableLicenseCountTool, fake).invoke({ category: 'l2Switch' })).resolves.toEqual({ ok: true });
        expect(fake.getAvailableLicenseCount).toHaveBeenCalledWith('l2Switch', undefined);
    });
});
