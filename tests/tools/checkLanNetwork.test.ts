import { describe, expect, it, vi } from 'vitest';

import { OmadaApiError } from '../../src/omadaClient/request.js';
import { registerCheckLanNetworkTool } from '../../src/tools/checkLanNetwork.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/checkLanNetwork', () => {
    it('reports valid networks and controller refusals', async () => {
        const fake = {
            checkNewLanNetwork: vi
                .fn()
                .mockResolvedValueOnce({ name: 'n' })
                .mockRejectedValueOnce(new OmadaApiError(-33500, 'Network name already existed.'))
                .mockRejectedValueOnce(new Error('boom')),
            checkLanNetworkChange: vi.fn().mockResolvedValue({ name: 'n' }),
        };
        const harness = toolHarness(registerCheckLanNetworkTool, fake);
        const payload = { name: 'n', igmpSnoopEnable: false, deviceType: 3 };
        await expect(harness.invoke({ payload })).resolves.toEqual({ valid: true, network: { name: 'n' } });
        await expect(harness.invoke({ payload })).resolves.toEqual({ valid: false, errorCode: -33500, message: 'Network name already existed.' });
        await expect(harness.invoke({ payload })).rejects.toThrow('boom');
        await expect(harness.invoke({ networkId: 'n1', payload })).resolves.toMatchObject({ valid: true });
        expect(fake.checkLanNetworkChange).toHaveBeenCalledWith('n1', payload, undefined, undefined);
    });
});
