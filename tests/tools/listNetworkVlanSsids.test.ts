import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkVlanSsidsTool } from '../../src/tools/listNetworkVlanSsids.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkVlanSsids', () => {
    it('calls listNetworkVlanSsids', async () => {
        const fake = { listNetworkVlanSsids: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListNetworkVlanSsidsTool, fake).invoke({ networkId: 'n1', vlan: 10, siteId: 's1' })).resolves.toEqual({
            ok: true,
        });
        expect(fake.listNetworkVlanSsids).toHaveBeenCalledWith('n1', 10, 1, 10, 's1', undefined);
    });
});
