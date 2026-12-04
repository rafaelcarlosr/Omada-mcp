import { describe, expect, it, vi } from 'vitest';

import { registerGetApsChannelInfoTool } from '../../src/tools/getApsChannelInfo.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApsChannelInfo', () => {
    it('sends the MACs in the controller form', async () => {
        const fake = { getApsChannelInfo: vi.fn().mockResolvedValue({ data: [] }) };
        const harness = toolHarness(registerGetApsChannelInfoTool, fake);
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:ff'], siteId: 's1' })).resolves.toEqual({ data: [] });
        expect(fake.getApsChannelInfo).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-FF'], 's1', undefined);
    });

    it('needs at least one AP', () => {
        const harness = toolHarness(registerGetApsChannelInfoTool, {});
        expect(harness.schema().safeParse({ apMacs: [] }).success).toBe(false);
    });
});
