import { describe, expect, it, vi } from 'vitest';

import { registerGetAvailableWanPortsTool } from '../../src/tools/getAvailableWanPorts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getAvailableWanPorts', () => {
    it('reads the WAN ports of one feature', async () => {
        const fake = { getAvailableWanPorts: vi.fn().mockResolvedValue({ enable: false, wanPorts: [] }) };
        const harness = toolHarness(registerGetAvailableWanPortsTool, fake);
        await expect(harness.invoke({ function: 4 })).resolves.toEqual({ enable: false, wanPorts: [] });
        expect(fake.getAvailableWanPorts).toHaveBeenCalledWith(4, undefined, undefined);
        await expect(harness.invoke({ function: 16 })).rejects.toThrow();
    });
});
