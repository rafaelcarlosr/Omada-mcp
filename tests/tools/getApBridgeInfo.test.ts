import { describe, expect, it, vi } from 'vitest';

import { registerGetApBridgeInfoTool } from '../../src/tools/getApBridgeInfo.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApBridgeInfo', () => {
    it('reads the AP setting', async () => {
        const fake = { getApBridgeInfo: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApBridgeInfoTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getApBridgeInfo).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 's1', undefined);
    });
});
