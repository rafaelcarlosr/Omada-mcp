import { describe, expect, it, vi } from 'vitest';

import { registerGetNetworkDhcpServerCapabilitiesTool } from '../../src/tools/getNetworkDhcpServerCapabilities.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getNetworkDhcpServerCapabilities', () => {
    it('calls getNetworkDhcpServerCapabilities', async () => {
        const fake = { getNetworkDhcpServerCapabilities: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetNetworkDhcpServerCapabilitiesTool, fake).invoke({ networkId: 'n1' })).resolves.toEqual({ ok: true });
        expect(fake.getNetworkDhcpServerCapabilities).toHaveBeenCalledWith('n1', undefined, undefined);
    });
});
