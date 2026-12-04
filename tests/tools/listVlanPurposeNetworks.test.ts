import { describe, expect, it, vi } from 'vitest';

import { registerListVlanPurposeNetworksTool } from '../../src/tools/listVlanPurposeNetworks.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listVlanPurposeNetworks', () => {
    it('calls listVlanPurposeNetworks', async () => {
        const fake = { listVlanPurposeNetworks: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListVlanPurposeNetworksTool, fake).invoke({ searchKey: 'iot' })).resolves.toEqual({ ok: true });
        expect(fake.listVlanPurposeNetworks).toHaveBeenCalledWith({ page: 1, pageSize: 10, searchKey: 'iot' }, undefined, undefined);
    });
});
