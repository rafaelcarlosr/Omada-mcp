import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceOnlineUpgradeResultTool } from '../../src/tools/getDeviceOnlineUpgradeResult.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceOnlineUpgradeResult', () => {
    it('calls getDeviceOnlineUpgradeResult', async () => {
        const fake = { getDeviceOnlineUpgradeResult: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetDeviceOnlineUpgradeResultTool, fake).invoke({ deviceMac: 'aa:bb:cc:dd:ee:01' })).resolves.toEqual({
            ok: true,
        });
        expect(fake.getDeviceOnlineUpgradeResult).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', undefined, undefined);
    });
});
