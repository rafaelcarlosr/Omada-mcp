import { describe, expect, it, vi } from 'vitest';

import { registerGetApPairingWindowResultTool } from '../../src/tools/getApPairingWindowResult.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApPairingWindowResult', () => {
    it('reads the AP setting', async () => {
        const fake = { getApPairingWindowResult: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApPairingWindowResultTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getApPairingWindowResult).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 's1', undefined);
    });
});
