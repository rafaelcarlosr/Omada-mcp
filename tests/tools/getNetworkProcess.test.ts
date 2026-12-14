import { describe, expect, it, vi } from 'vitest';

import { registerGetNetworkProcessTool } from '../../src/tools/getNetworkProcess.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getNetworkProcess', () => {
    it('reads the full process by default and the brief one on request', async () => {
        const fake = {
            getNetworkProcess: vi.fn().mockResolvedValue({ state: 0, config: {} }),
            getNetworkBriefProcess: vi.fn().mockResolvedValue({ state: 0 }),
        };
        const harness = toolHarness(registerGetNetworkProcessTool, fake);
        await expect(harness.invoke({ networkId: 'n1' })).resolves.toEqual({ state: 0, config: {} });
        await expect(harness.invoke({ networkId: 'n1', brief: true, siteId: 's1' })).resolves.toEqual({ state: 0 });
        expect(fake.getNetworkProcess).toHaveBeenCalledWith('n1', undefined, undefined);
        expect(fake.getNetworkBriefProcess).toHaveBeenCalledWith('n1', 's1', undefined);
    });
});
