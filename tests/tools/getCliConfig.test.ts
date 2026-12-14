import { describe, expect, it, vi } from 'vitest';

import { registerGetCliConfigTool } from '../../src/tools/getCliConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getCliConfig', () => {
    it('reads one configuration', async () => {
        const fake = { getCliConfig: vi.fn().mockResolvedValue({ id: 'c1' }) };
        await expect(toolHarness(registerGetCliConfigTool, fake).invoke({ cliType: 0, configId: 'c1', siteId: 's1' })).resolves.toEqual({ id: 'c1' });
        expect(fake.getCliConfig).toHaveBeenCalledWith(0, 'c1', 's1', undefined);
    });
});
