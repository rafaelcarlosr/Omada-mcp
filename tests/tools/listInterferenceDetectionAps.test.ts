import { describe, expect, it, vi } from 'vitest';

import { registerListInterferenceDetectionApsTool } from '../../src/tools/listInterferenceDetectionAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listInterferenceDetectionAps', () => {
    it('returns what the controller reports', async () => {
        const fake = { listInterferenceDetectionAps: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListInterferenceDetectionApsTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listInterferenceDetectionAps).toHaveBeenCalledWith(...(['s1', undefined] as const));
    });
});
