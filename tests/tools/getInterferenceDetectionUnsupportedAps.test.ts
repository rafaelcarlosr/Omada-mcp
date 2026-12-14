import { describe, expect, it, vi } from 'vitest';

import { registerGetInterferenceDetectionUnsupportedApsTool } from '../../src/tools/getInterferenceDetectionUnsupportedAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getInterferenceDetectionUnsupportedAps', () => {
    it('returns what the controller reports', async () => {
        const fake = { getInterferenceDetectionUnsupportedAps: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetInterferenceDetectionUnsupportedApsTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getInterferenceDetectionUnsupportedAps).toHaveBeenCalledWith(...(['s1', undefined] as const));
    });
});
