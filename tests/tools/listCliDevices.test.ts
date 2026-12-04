import { describe, expect, it, vi } from 'vitest';

import { registerListCliDevicesTool } from '../../src/tools/listCliDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listCliDevices', () => {
    it('lists target switches, or import switches with forImport', async () => {
        const fake = { listCliDevices: vi.fn().mockResolvedValue(['create']), listCliImportDevices: vi.fn().mockResolvedValue(['import']) };
        const harness = toolHarness(registerListCliDevicesTool, fake);
        await expect(harness.invoke({})).resolves.toEqual(['create']);
        await expect(harness.invoke({ forImport: true })).resolves.toEqual(['import']);
    });
});
