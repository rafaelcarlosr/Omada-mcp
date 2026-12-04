import { describe, expect, it, vi } from 'vitest';

import { registerGetSitesStatisticTool } from '../../src/tools/getSitesStatistic.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSitesStatistic', () => {
    it('reads the statistics of chosen sites', async () => {
        const fake = { getSitesStatistic: vi.fn().mockResolvedValue({ siteStatisticMap: {} }) };
        const harness = toolHarness(registerGetSitesStatisticTool, fake);
        await expect(harness.invoke({ siteIds: ['s1'] })).resolves.toEqual({ siteStatisticMap: {} });
        expect(fake.getSitesStatistic).toHaveBeenCalledWith(['s1'], undefined);
        expect(harness.schema().safeParse({ siteIds: [] }).success).toBe(false);
    });
});
