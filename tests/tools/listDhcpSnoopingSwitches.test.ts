import { describe, expect, it, vi } from 'vitest';

import { registerListDhcpSnoopingSwitchesTool } from '../../src/tools/listDhcpSnoopingSwitches.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listDhcpSnoopingSwitches', () => {
    it('returns what the controller reports', async () => {
        const fake = {
            listDhcpSnoopingSwitches: vi
                .fn()
                .mockResolvedValue([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }], allPorts: [1], allLags: [2], oswStack: {} }]),
        };
        const harness = toolHarness(registerListDhcpSnoopingSwitchesTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2' }] }]);
        expect(fake.listDhcpSnoopingSwitches).toHaveBeenCalledWith('s1', undefined);
    });
});
