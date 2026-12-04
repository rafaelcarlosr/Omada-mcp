import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkVlanPortsTool } from '../../src/tools/listNetworkVlanPorts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkVlanPorts', () => {
    it('calls listNetworkVlanPorts', async () => {
        const fake = { listNetworkVlanPorts: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListNetworkVlanPortsTool, fake).invoke({ networkId: 'n1', vlan: 10, page: 2 })).resolves.toEqual({
            ok: true,
        });
        expect(fake.listNetworkVlanPorts).toHaveBeenCalledWith('n1', 10, 2, 10, undefined, undefined);
    });
});
