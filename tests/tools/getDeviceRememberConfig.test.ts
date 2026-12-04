import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceRememberConfigTool } from '../../src/tools/getDeviceRememberConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceRememberConfig', () => {
    it('calls getDeviceRememberConfig', async () => {
        const fake = { getDeviceRememberConfig: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetDeviceRememberConfigTool, fake).invoke({ deviceMac: 'aa:bb:cc:dd:ee:01' })).resolves.toEqual({
            ok: true,
        });
        expect(fake.getDeviceRememberConfig).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', undefined, undefined);
    });
});
