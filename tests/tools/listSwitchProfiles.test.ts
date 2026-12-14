import { describe, expect, it, vi } from 'vitest';

import { registerListSwitchProfilesTool } from '../../src/tools/listSwitchProfiles.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listSwitchProfiles', () => {
    it('lists one page of switch profiles', async () => {
        const fake = { listSwitchProfiles: vi.fn().mockResolvedValue({ totalRows: 0, data: [] }) };
        await expect(toolHarness(registerListSwitchProfilesTool, fake).invoke({ page: 2, pageSize: 5, siteId: 's1' })).resolves.toEqual({
            totalRows: 0,
            data: [],
        });
        expect(fake.listSwitchProfiles).toHaveBeenCalledWith(2, 5, 's1', undefined);
    });
});
