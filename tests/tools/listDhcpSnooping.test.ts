import { describe, expect, it, vi } from 'vitest';

import { registerListDhcpSnoopingTool } from '../../src/tools/listDhcpSnooping.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listDhcpSnooping', () => {
    it('returns what the controller reports', async () => {
        const fake = {
            listDhcpSnooping: vi
                .fn()
                .mockResolvedValue([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }], allPorts: [1], allLags: [2], oswStack: {} }]),
        };
        const harness = toolHarness(registerListDhcpSnoopingTool, fake);
        await expect(harness.invoke({ siteId: 's1' })).resolves.toEqual([{ id: 'e1', mac: 'm', ports: [{ port: 2, name: 'p2', speed: 3 }] }]);
        expect(fake.listDhcpSnooping).toHaveBeenCalledWith('s1', undefined);
    });
});
