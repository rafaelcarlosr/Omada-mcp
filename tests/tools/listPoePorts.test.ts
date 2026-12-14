import { describe, expect, it, vi } from 'vitest';

import { registerListPoePortsTool } from '../../src/tools/listPoePorts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listPoePorts', () => {
    it('reads the site state', async () => {
        const fake = { listPoePorts: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListPoePortsTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ ok: true });
        expect(fake.listPoePorts).toHaveBeenCalledWith('s1', undefined);
    });
});
