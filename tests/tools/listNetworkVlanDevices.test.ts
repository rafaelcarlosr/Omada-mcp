import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkVlanDevicesTool } from '../../src/tools/listNetworkVlanDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkVlanDevices', () => {
    it('calls listNetworkVlanDevices', async () => {
        const fake = { listNetworkVlanDevices: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListNetworkVlanDevicesTool, fake).invoke({ networkId: 'n1', vlan: 10 })).resolves.toEqual({ ok: true });
        expect(fake.listNetworkVlanDevices).toHaveBeenCalledWith('n1', 10, undefined, undefined);
    });
});
