import { describe, expect, it, vi } from 'vitest';

import { registerListArpDetectionsTool } from '../../src/tools/listArpDetections.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listArpDetections', () => {
    it('returns what the controller reports', async () => {
        const fake = {
            listArpDetections: vi
                .fn()
                .mockResolvedValue([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }], allPorts: [1], allLags: [2], oswStack: {} }]),
        };
        const harness = toolHarness(registerListArpDetectionsTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }] }]);
        expect(fake.listArpDetections).toHaveBeenCalledWith('s1', undefined);
    });
});
