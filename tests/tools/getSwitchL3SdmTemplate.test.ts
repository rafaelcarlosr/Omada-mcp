import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchL3SdmTemplateTool } from '../../src/tools/getSwitchL3SdmTemplate.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchL3SdmTemplate', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchL3SdmTemplate: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchL3SdmTemplateTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchL3SdmTemplate).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
