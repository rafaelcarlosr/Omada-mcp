import { describe, expect, it, vi } from 'vitest';

import { registerListApWifiInterferenceTool } from '../../src/tools/listApWifiInterference.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listApWifiInterference', () => {
    it('returns what the controller reports', async () => {
        const fake = { listApWifiInterference: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListApWifiInterferenceTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-02' })).resolves.toEqual({ marker: 1 });
        expect(fake.listApWifiInterference).toHaveBeenCalledWith(...(['AA-BB-CC-DD-EE-02', undefined, undefined] as const));
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
