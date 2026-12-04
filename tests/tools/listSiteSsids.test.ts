import { describe, expect, it, vi } from 'vitest';

import { registerListSiteSsidsTool } from '../../src/tools/listSiteSsids.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSiteSsids', () => {
    it('lists one page of the site SSIDs', async () => {
        const fake = { listSiteSsidsPage: vi.fn().mockResolvedValue({ data: [] }) };
        await expect(toolHarness(registerListSiteSsidsTool, fake).invoke({ page: 2, pageSize: 5, siteId: 's1' })).resolves.toEqual({ data: [] });
        expect(fake.listSiteSsidsPage).toHaveBeenCalledWith(2, 5, 's1', undefined);
    });
});
