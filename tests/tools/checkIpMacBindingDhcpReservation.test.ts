import { describe, expect, it, vi } from 'vitest';

import { OmadaApiError } from '../../src/omadaClient/request.js';
import { registerCheckIpMacBindingDhcpReservationTool } from '../../src/tools/checkIpMacBindingDhcpReservation.js';
import { toolHarness } from '../helpers/toolHarness.js';

const args = { mac: 'AA-BB-CC-DD-EE-01', ip: '192.168.0.9', interfaceId: 'n1' };

describe('tools/checkIpMacBindingDhcpReservation', () => {
    it('reports no conflict, a controller conflict, or rethrows other errors', async () => {
        const fake = {
            checkIpMacBindingDhcpReservation: vi
                .fn()
                .mockResolvedValueOnce(undefined)
                .mockRejectedValueOnce(new OmadaApiError(-34515, 'conflicts'))
                .mockRejectedValueOnce(new Error('network')),
        };
        const harness = toolHarness(registerCheckIpMacBindingDhcpReservationTool, fake);
        await expect(harness.invoke({ ...args, imbId: 'b1' })).resolves.toEqual({ conflict: false });
        expect(fake.checkIpMacBindingDhcpReservation).toHaveBeenCalledWith({ ...args, imbId: 'b1' }, undefined, undefined);
        await expect(harness.invoke(args)).resolves.toEqual({ conflict: true, errorCode: -34515, message: 'conflicts' });
        await expect(harness.invoke(args)).rejects.toThrow('network');
    });
});
