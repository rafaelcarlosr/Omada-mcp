import { describe, expect, it, vi } from 'vitest';

import { registerListArpDetectionSwitchesTool } from '../../src/tools/listArpDetectionSwitches.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listArpDetectionSwitches', () => {
    it('returns what the controller reports', async () => {
        const fake = {
            listArpDetectionSwitches: vi
                .fn()
                .mockResolvedValue([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }], allPorts: [1], allLags: [2], oswStack: {} }]),
        };
        const harness = toolHarness(registerListArpDetectionSwitchesTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2' }] }]);
        expect(fake.listArpDetectionSwitches).toHaveBeenCalledWith('s1', undefined);
    });
});
