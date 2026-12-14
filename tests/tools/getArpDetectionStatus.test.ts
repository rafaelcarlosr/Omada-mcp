import { describe, expect, it, vi } from 'vitest';

import { registerGetArpDetectionStatusTool } from '../../src/tools/getArpDetectionStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getArpDetectionStatus', () => {
    it('returns what the controller reports', async () => {
        const fake = { getArpDetectionStatus: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetArpDetectionStatusTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getArpDetectionStatus).toHaveBeenCalledWith('s1', undefined);
    });
});
