import { describe, expect, it, vi } from 'vitest';

import { registerExportDhcpReservationsTool } from '../../src/tools/exportDhcpReservations.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/exportDhcpReservations', () => {
    it('uses the full export without filters and the filtered one otherwise', async () => {
        const fake = { exportDhcpReservations: vi.fn().mockResolvedValue('full'), exportSelectedDhcpReservations: vi.fn().mockResolvedValue('some') };
        const harness = toolHarness(registerExportDhcpReservationsTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ format: 'csv', content: 'full' });
        await expect(harness.invoke({ netId: 'n1', searchKey: 'x' })).resolves.toEqual({ format: 'csv', content: 'some' });
        await harness.invoke({ selectType: 'include', macs: ['AA-BB-CC-DD-EE-01'] });
        expect(fake.exportSelectedDhcpReservations).toHaveBeenNthCalledWith(
            1,
            { selectType: 'all', netId: 'n1', searchKey: 'x' },
            undefined,
            undefined
        );
        expect(fake.exportSelectedDhcpReservations).toHaveBeenNthCalledWith(
            2,
            { selectType: 'include', macs: ['AA-BB-CC-DD-EE-01'] },
            undefined,
            undefined
        );
    });
});
