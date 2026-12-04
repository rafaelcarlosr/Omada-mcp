import { describe, expect, it, vi } from 'vitest';

import { registerGetLanNetworkListV3Tool } from '../../src/tools/getLanNetworkListV3.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getLanNetworkListV3', () => {
    it('calls listLanNetworksV3', async () => {
        const fake = { listLanNetworksV3: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetLanNetworkListV3Tool, fake).invoke({ page: 3, pageSize: 20 })).resolves.toEqual({ ok: true });
        expect(fake.listLanNetworksV3).toHaveBeenCalledWith(3, 20, undefined, undefined);
    });
});
