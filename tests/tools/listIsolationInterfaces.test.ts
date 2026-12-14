import { describe, expect, it, vi } from 'vitest';

import { registerListIsolationInterfacesTool } from '../../src/tools/listIsolationInterfaces.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listIsolationInterfaces', () => {
    it('calls listIsolationInterfaces', async () => {
        const fake = { listIsolationInterfaces: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListIsolationInterfacesTool, fake).invoke({ isolationFilter: 2, searchKey: 'lan' })).resolves.toEqual({
            ok: true,
        });
        expect(fake.listIsolationInterfaces).toHaveBeenCalledWith(2, 'lan', undefined, undefined);
    });
});
