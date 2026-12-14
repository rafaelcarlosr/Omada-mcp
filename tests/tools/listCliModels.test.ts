import { describe, expect, it, vi } from 'vitest';

import { registerListCliModelsTool } from '../../src/tools/listCliModels.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listCliModels', () => {
    it('lists switch models', async () => {
        const fake = { listCliModels: vi.fn().mockResolvedValue([{ model: 'S4500-8G' }]) };
        await expect(toolHarness(registerListCliModelsTool, fake).invoke({})).resolves.toEqual([{ model: 'S4500-8G' }]);
        expect(fake.listCliModels).toHaveBeenCalledWith(undefined, undefined);
    });
});
