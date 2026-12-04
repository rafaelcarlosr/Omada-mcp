import { describe, expect, it, vi } from 'vitest';

import { registerListWlanGroupsPagedTool } from '../../src/tools/listWlanGroupsPaged.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listWlanGroupsPaged', () => {
    it('lists one page, with the search key only when given', async () => {
        const fake = { listWlanGroupsPage: vi.fn().mockResolvedValue({ maxSsids2G: 8 }) };
        const harness = toolHarness(registerListWlanGroupsPagedTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ maxSsids2G: 8 });
        await harness.invoke({ searchKey: 'Def' });
        expect(fake.listWlanGroupsPage).toHaveBeenNthCalledWith(1, { page: 1, pageSize: 10 }, undefined, undefined);
        expect(fake.listWlanGroupsPage).toHaveBeenNthCalledWith(2, { page: 1, pageSize: 10, searchKey: 'Def' }, undefined, undefined);
    });
});
