import { describe, expect, it, vi } from 'vitest';

import { registerListCliConfigsTool } from '../../src/tools/listCliConfigs.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listCliConfigs', () => {
    it('lists one page of a CLI type', async () => {
        const fake = { listCliConfigs: vi.fn().mockResolvedValue({ data: [] }) };
        await expect(toolHarness(registerListCliConfigsTool, fake).invoke({ cliType: 1 })).resolves.toEqual({ data: [] });
        expect(fake.listCliConfigs).toHaveBeenCalledWith(1, 1, 10, undefined, undefined);
    });
});
