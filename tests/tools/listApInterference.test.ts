import { describe, expect, it, vi } from 'vitest';

import { registerListApInterferenceTool } from '../../src/tools/listApInterference.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listApInterference', () => {
    it('returns what the controller reports', async () => {
        const fake = { listApInterference: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListApInterferenceTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-02' })).resolves.toEqual({ marker: 1 });
        expect(fake.listApInterference).toHaveBeenCalledWith(...(['AA-BB-CC-DD-EE-02', undefined, undefined] as const));
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
