import { describe, expect, it, vi } from 'vitest';

import { registerGetApSpectralScanResultTool } from '../../src/tools/getApSpectralScanResult.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApSpectralScanResult', () => {
    it('returns what the controller reports', async () => {
        const fake = { getApSpectralScanResult: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApSpectralScanResultTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-02', times: 0 })).resolves.toEqual({ marker: 1 });
        expect(fake.getApSpectralScanResult).toHaveBeenCalledWith(...(['AA-BB-CC-DD-EE-02', 0, undefined, undefined] as const));
        expect(harness.schema().safeParse({ apMac: 'AA-BB-CC-DD-EE-02', times: -1 }).success).toBe(false);
    });
});
