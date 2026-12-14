import { describe, expect, it, vi } from 'vitest';

import { registerGetDhcpSnoopingBindingsTool } from '../../src/tools/getDhcpSnoopingBindings.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDhcpSnoopingBindings', () => {
    it('reads the learned bindings of chosen ports', async () => {
        const fake = { getDhcpSnoopingBindings: vi.fn().mockResolvedValue([]) };
        const harness = toolHarness(registerGetDhcpSnoopingBindingsTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', ports: [2], siteId: 's1' })).resolves.toEqual([]);
        expect(fake.getDhcpSnoopingBindings).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', [2], 's1', undefined);
        expect(harness.schema().safeParse({ switchMac: 'AA-BB-CC-DD-EE-01', ports: [] }).success).toBe(false);
    });
});
