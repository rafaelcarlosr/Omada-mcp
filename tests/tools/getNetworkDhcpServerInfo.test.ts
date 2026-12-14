import { describe, expect, it, vi } from 'vitest';

import { registerGetNetworkDhcpServerInfoTool } from '../../src/tools/getNetworkDhcpServerInfo.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getNetworkDhcpServerInfo', () => {
    it('calls getNetworkDhcpServerInfo', async () => {
        const fake = { getNetworkDhcpServerInfo: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetNetworkDhcpServerInfoTool, fake).invoke({ networkId: 'n1' })).resolves.toEqual({ ok: true });
        expect(fake.getNetworkDhcpServerInfo).toHaveBeenCalledWith('n1', undefined, undefined);
    });
});
