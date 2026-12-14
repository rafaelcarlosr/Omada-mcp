import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceUplinkInfoTool } from '../../src/tools/getDeviceUplinkInfo.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceUplinkInfo', () => {
    it('calls getDeviceUplinkInfo', async () => {
        const fake = { getDeviceUplinkInfo: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetDeviceUplinkInfoTool, fake).invoke({ deviceMacs: ['aa:bb:cc:dd:ee:01'] })).resolves.toEqual({ ok: true });
        expect(fake.getDeviceUplinkInfo).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], undefined, undefined);
    });
});
