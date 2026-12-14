import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchQosQueueSchedulingTool } from '../../src/tools/getSwitchQosQueueScheduling.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchQosQueueScheduling', () => {
    it('returns what the controller reports', async () => {
        const fake = { getSwitchQosQueueScheduling: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetSwitchQosQueueSchedulingTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getSwitchQosQueueScheduling).toHaveBeenCalledWith('s1', undefined);
    });
});
