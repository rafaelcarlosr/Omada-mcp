import { describe, expect, it, vi } from 'vitest';

import { registerGetDhcpSnoopingStatusTool } from '../../src/tools/getDhcpSnoopingStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDhcpSnoopingStatus', () => {
    it('returns what the controller reports', async () => {
        const fake = { getDhcpSnoopingStatus: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetDhcpSnoopingStatusTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getDhcpSnoopingStatus).toHaveBeenCalledWith('s1', undefined);
    });
});
