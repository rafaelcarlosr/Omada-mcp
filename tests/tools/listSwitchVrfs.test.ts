import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchVrfsTool } from '../../src/tools/listSwitchVrfs.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchVrfs', () => {
    it('returns what the controller reports', async () => {
        const fake = { listSwitchVrfs: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListSwitchVrfsTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.listSwitchVrfs).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
