import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkDevicePortsTool } from '../../src/tools/listNetworkDevicePorts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkDevicePorts', () => {
    it('uses the new or the change route', async () => {
        const fake = {
            listNewNetworkDevicePorts: vi.fn().mockResolvedValue(['new']),
            listNetworkChangeDevicePorts: vi.fn().mockResolvedValue(['change']),
        };
        const harness = toolHarness(registerListNetworkDevicePortsTool, fake);
        const query = { macs: ['3C-64-CF-DA-6E-8B'], vlanType: 0, vlan: 10 };
        await expect(harness.invoke({ query })).resolves.toEqual(['new']);
        await expect(harness.invoke({ networkId: 'n1', query })).resolves.toEqual(['change']);
        expect(fake.listNetworkChangeDevicePorts).toHaveBeenCalledWith('n1', query, undefined, undefined);
    });
});
