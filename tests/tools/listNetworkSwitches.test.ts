import { describe, expect, it, vi } from 'vitest';

import { registerListNetworkSwitchesTool } from '../../src/tools/listNetworkSwitches.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNetworkSwitches', () => {
    it('lists the switches carrying networks', async () => {
        const fake = { listNetworkSwitches: vi.fn().mockResolvedValue({ data: [] }) };
        const harness = toolHarness(registerListNetworkSwitchesTool, fake);
        await harness.invoke({ networkIds: ['n1'] });
        await harness.invoke({ networkIds: ['n1'], searchKey: 'sw' });
        expect(fake.listNetworkSwitches).toHaveBeenNthCalledWith(1, { networkIds: ['n1'], page: 1, pageSize: 10 }, undefined, undefined);
        expect(fake.listNetworkSwitches).toHaveBeenNthCalledWith(
            2,
            { networkIds: ['n1'], page: 1, pageSize: 10, searchKey: 'sw' },
            undefined,
            undefined
        );
    });
});
