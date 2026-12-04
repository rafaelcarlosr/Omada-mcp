import { describe, expect, it, vi } from 'vitest';

import { registerCheckDeviceMacTypeTool } from '../../src/tools/checkDeviceMacType.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/checkDeviceMacType', () => {
    it('calls checkDeviceMacType', async () => {
        const fake = { checkDeviceMacType: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerCheckDeviceMacTypeTool, fake).invoke({ deviceMac: 'aa:bb:cc:dd:ee:01' })).resolves.toEqual({ ok: true });
        expect(fake.checkDeviceMacType).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', undefined, undefined);
    });
});
