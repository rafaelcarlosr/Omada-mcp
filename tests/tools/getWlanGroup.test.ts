import { describe, expect, it, vi } from 'vitest';

import { registerGetWlanGroupTool } from '../../src/tools/getWlanGroup.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getWlanGroup', () => {
    it('reads one WLAN group', async () => {
        const fake = { getWlanGroup: vi.fn().mockResolvedValue({ wlanId: 'w1', primary: true }) };
        await expect(toolHarness(registerGetWlanGroupTool, fake).invoke({ wlanId: 'w1' })).resolves.toEqual({ wlanId: 'w1', primary: true });
        expect(fake.getWlanGroup).toHaveBeenCalledWith('w1', undefined, undefined);
    });
});
