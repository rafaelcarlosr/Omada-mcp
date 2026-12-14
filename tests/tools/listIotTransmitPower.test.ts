import { describe, expect, it, vi } from 'vitest';

import { registerListIotTransmitPowerTool } from '../../src/tools/listIotTransmitPower.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listIotTransmitPower', () => {
    it('lists one page, with the search key only when given', async () => {
        const fake = { listIotTransmitPower: vi.fn().mockResolvedValue({ data: [] }) };
        const harness = toolHarness(registerListIotTransmitPowerTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ data: [] });
        await harness.invoke({ searchKey: 'ap' });
        expect(fake.listIotTransmitPower).toHaveBeenNthCalledWith(1, { page: 1, pageSize: 10 }, undefined, undefined);
        expect(fake.listIotTransmitPower).toHaveBeenNthCalledWith(2, { page: 1, pageSize: 10, searchKey: 'ap' }, undefined, undefined);
    });
});
