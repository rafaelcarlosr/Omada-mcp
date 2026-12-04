import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchQosDscpMappingTool } from '../../src/tools/getSwitchQosDscpMapping.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchQosDscpMapping', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchQosDscpMapping: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchQosDscpMappingTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchQosDscpMapping).toHaveBeenCalledWith('s1', undefined);
    });
});
