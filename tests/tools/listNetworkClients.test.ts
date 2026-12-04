import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkClientsTool } from '../../src/tools/listNetworkClients.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkClients', () => {
    it('calls listNetworkClients', async () => {
        const fake = { listNetworkClients: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListNetworkClientsTool, fake).invoke({})).resolves.toEqual({ ok: true });
        expect(fake.listNetworkClients).toHaveBeenCalledWith({ page: 1, pageSize: 10, searchKey: undefined }, undefined, undefined);
    });
});
