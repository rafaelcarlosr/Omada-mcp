import { describe, expect, it, vi } from 'vitest';

import { registerCheckRadsecUnsupportedDevicesTool } from '../../src/tools/checkRadsecUnsupportedDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/checkRadsecUnsupportedDevices', () => {
    it('calls checkRadsecUnsupportedDevices', async () => {
        const fake = { checkRadsecUnsupportedDevices: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerCheckRadsecUnsupportedDevicesTool, fake).invoke({})).resolves.toEqual({ ok: true });
        expect(fake.checkRadsecUnsupportedDevices).toHaveBeenCalledWith(undefined, undefined);
    });
});
