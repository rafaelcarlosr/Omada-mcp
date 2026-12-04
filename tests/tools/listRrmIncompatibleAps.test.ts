import { describe, expect, it, vi } from 'vitest';

import { registerListRrmIncompatibleApsTool } from '../../src/tools/listRrmIncompatibleAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listRrmIncompatibleAps', () => {
    it('returns what the controller reports', async () => {
        const fake = { listRrmIncompatibleAps: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerListRrmIncompatibleApsTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ marker: 1 });
        expect(fake.listRrmIncompatibleAps).toHaveBeenCalledWith(undefined, undefined);
        await harness.invoke({ siteId: 's1' });
        expect(fake.listRrmIncompatibleAps).toHaveBeenLastCalledWith('s1', undefined);
    });
});
