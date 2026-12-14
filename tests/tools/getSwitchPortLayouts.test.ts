import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchPortLayoutsTool } from '../../src/tools/getSwitchPortLayouts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchPortLayouts', () => {
    it('returns every layout, or only matching models', async () => {
        const layouts = { oswPortLayoutMap: { 'SG2008P v3.20': [[{ port: 1 }]], 'SG3452X v1.0': [] } };
        const fake = { getSwitchPortLayouts: vi.fn().mockResolvedValue(layouts) };
        const harness = toolHarness(registerGetSwitchPortLayoutsTool, fake);
        await expect(harness.invoke({})).resolves.toEqual(layouts);
        await expect(harness.invoke({ model: 'sg2008' })).resolves.toEqual({ oswPortLayoutMap: { 'SG2008P v3.20': [[{ port: 1 }]] } });
        fake.getSwitchPortLayouts.mockResolvedValue([1]);
        await expect(harness.invoke({ model: 'x' })).resolves.toEqual([1]);
    });
});
