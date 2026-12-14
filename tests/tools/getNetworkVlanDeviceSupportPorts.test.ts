import { describe, expect, it, vi } from 'vitest';

import { registerGetNetworkVlanDeviceSupportPortsTool } from '../../src/tools/getNetworkVlanDeviceSupportPorts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getNetworkVlanDeviceSupportPorts', () => {
    it('calls getNetworkVlanDeviceSupportPorts', async () => {
        const fake = { getNetworkVlanDeviceSupportPorts: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetNetworkVlanDeviceSupportPortsTool, fake).invoke({ networkId: 'n1', vlan: 1 })).resolves.toEqual({
            ok: true,
        });
        expect(fake.getNetworkVlanDeviceSupportPorts).toHaveBeenCalledWith('n1', 1, undefined, undefined);
    });
});
