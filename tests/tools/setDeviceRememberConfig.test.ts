import { describe, expect, it, vi } from 'vitest';

import { registerSetDeviceRememberConfigTool } from '../../src/tools/setDeviceRememberConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setDeviceRememberConfig', () => {
    it('previews, applies once and verifies; refuses values other than 0, 1 and 2', async () => {
        let remember = 2;
        const fake = {
            getDeviceRememberConfig: vi.fn(async () => ({ remember })),
            setDeviceRememberConfig: vi.fn((_mac: string, value: number) => {
                remember = value;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetDeviceRememberConfigTool, fake);
        await expect(harness.invoke({ deviceMac: 'aa:bb:cc:dd:ee:01', remember: 1 })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ deviceMac: 'aa:bb:cc:dd:ee:01', remember: 1, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setDeviceRememberConfig).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 1, undefined, undefined);
        await expect(harness.invoke({ deviceMac: 'aa:bb:cc:dd:ee:01', remember: 3 })).rejects.toThrow();
    });
});
