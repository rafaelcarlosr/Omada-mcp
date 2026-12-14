import { describe, expect, it, vi } from 'vitest';

import { registerGetApChannelLoadTool } from '../../src/tools/getApChannelLoad.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApChannelLoad', () => {
    it('returns what the controller reports', async () => {
        const fake = { getApChannelLoad: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApChannelLoadTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-02' })).resolves.toEqual({ marker: 1 });
        expect(fake.getApChannelLoad).toHaveBeenCalledWith(...(['AA-BB-CC-DD-EE-02', undefined, undefined] as const));
        expect(harness.schema().safeParse({ apMac: 'nope' }).success).toBe(false);
    });
});
