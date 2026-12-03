import { describe, expect, it, vi } from 'vitest';

import { registerGetApSpectralScanHistoryTool } from '../../src/tools/getApSpectralScanHistory.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApSpectralScanHistory', () => {
    it('returns what the controller reports', async () => {
        const fake = { getApSpectralScanHistory: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApSpectralScanHistoryTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-02' })).resolves.toEqual({ marker: 1 });
        expect(fake.getApSpectralScanHistory).toHaveBeenCalledWith(...(['AA-BB-CC-DD-EE-02', undefined, undefined] as const));
        expect(harness.schema().safeParse({}).success).toBe(false);
    });
});
