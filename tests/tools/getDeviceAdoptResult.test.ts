import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceAdoptResultTool } from '../../src/tools/getDeviceAdoptResult.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceAdoptResult', () => {
    it('calls getDeviceAdoptResult', async () => {
        const fake = { getDeviceAdoptResult: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetDeviceAdoptResultTool, fake).invoke({ deviceMac: 'aa:bb:cc:dd:ee:01', siteId: 's1' })).resolves.toEqual({
            ok: true,
        });
        expect(fake.getDeviceAdoptResult).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 's1', undefined);
    });
});
