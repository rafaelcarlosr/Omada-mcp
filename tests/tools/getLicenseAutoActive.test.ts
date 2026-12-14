import { describe, expect, it, vi } from 'vitest';

import { registerGetLicenseAutoActiveTool } from '../../src/tools/getLicenseAutoActive.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getLicenseAutoActive', () => {
    it('calls getLicenseAutoActive', async () => {
        const fake = { getLicenseAutoActive: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetLicenseAutoActiveTool, fake).invoke({})).resolves.toEqual({ ok: true });
        expect(fake.getLicenseAutoActive).toHaveBeenCalledWith(undefined);
    });
});
