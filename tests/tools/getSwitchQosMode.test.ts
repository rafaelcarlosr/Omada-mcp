import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchQosModeTool } from '../../src/tools/getSwitchQosMode.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchQosMode', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchQosMode: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchQosModeTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchQosMode).toHaveBeenCalledWith('s1', undefined);
    });
});
