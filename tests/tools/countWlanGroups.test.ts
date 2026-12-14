import { describe, expect, it, vi } from 'vitest';

import { registerCountWlanGroupsTool } from '../../src/tools/countWlanGroups.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/countWlanGroups', () => {
    it('counts WLAN groups', async () => {
        const fake = { countWlanGroups: vi.fn().mockResolvedValue({ exceeded: false, wlanGroupNum: 2 }) };
        await expect(toolHarness(registerCountWlanGroupsTool, fake).invoke({})).resolves.toEqual({ exceeded: false, wlanGroupNum: 2 });
    });
});
