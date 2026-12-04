import { describe, expect, it, vi } from 'vitest';

import { registerSetLicenseAutoActiveTool } from '../../src/tools/setLicenseAutoActive.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setLicenseAutoActive', () => {
    it('previews, applies once and verifies', async () => {
        let autoActive = false;
        const fake = {
            getLicenseAutoActive: vi.fn(() => Promise.resolve({ autoActive })),
            setLicenseAutoActive: vi.fn((value: boolean) => {
                autoActive = value;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetLicenseAutoActiveTool, fake);
        await expect(harness.invoke({ autoActive: true })).resolves.toMatchObject({ status: 'planned' });
        expect(fake.setLicenseAutoActive).not.toHaveBeenCalled();
        await expect(harness.invoke({ autoActive: true, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setLicenseAutoActive).toHaveBeenCalledWith(true, undefined);
    });
});
