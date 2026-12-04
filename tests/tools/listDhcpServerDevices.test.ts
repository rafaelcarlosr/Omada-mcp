import { describe, expect, it, vi } from 'vitest';

import { registerListDhcpServerDevicesTool } from '../../src/tools/listDhcpServerDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listDhcpServerDevices', () => {
    it('calls listDhcpServerDevices', async () => {
        const fake = { listDhcpServerDevices: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerListDhcpServerDevicesTool, fake).invoke({ pageSize: 50 })).resolves.toEqual({ ok: true });
        expect(fake.listDhcpServerDevices).toHaveBeenCalledWith(1, 50, undefined, undefined);
    });
});
