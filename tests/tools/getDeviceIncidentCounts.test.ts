import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceIncidentCountsTool } from '../../src/tools/getDeviceIncidentCounts.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceIncidentCounts', () => {
    it('reads one site by default and the controller with global:true', async () => {
        const fake = {
            getSiteDeviceIncidentCounts: vi.fn().mockResolvedValue({ site: true }),
            getGlobalDeviceIncidentCounts: vi.fn().mockResolvedValue({ global: true }),
        };
        const harness = toolHarness(registerGetDeviceIncidentCountsTool, fake);
        await expect(harness.invoke({ deviceMacs: ['aa:bb:cc:dd:ee:01'], siteId: 's1' })).resolves.toEqual({ site: true });
        await expect(harness.invoke({ deviceMacs: ['aa:bb:cc:dd:ee:01'], global: true })).resolves.toEqual({ global: true });
        expect(fake.getSiteDeviceIncidentCounts).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], 's1', undefined);
        expect(fake.getGlobalDeviceIncidentCounts).toHaveBeenCalledWith(['AA-BB-CC-DD-EE-01'], undefined);
    });
});
