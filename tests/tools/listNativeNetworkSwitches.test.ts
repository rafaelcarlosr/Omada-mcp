import { describe, expect, it, vi } from 'vitest';

import { registerListNativeNetworkSwitchesTool } from '../../src/tools/listNativeNetworkSwitches.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listNativeNetworkSwitches', () => {
    it('lists switches using networks as native network', async () => {
        const fake = { listNativeNetworkSwitches: vi.fn().mockResolvedValue({ data: [] }) };
        const harness = toolHarness(registerListNativeNetworkSwitchesTool, fake);
        await harness.invoke({});
        await harness.invoke({ selectType: 'include', ids: ['n1'] });
        expect(fake.listNativeNetworkSwitches).toHaveBeenNthCalledWith(1, { page: 1, pageSize: 10 }, undefined, undefined);
        expect(fake.listNativeNetworkSwitches).toHaveBeenNthCalledWith(
            2,
            { page: 1, pageSize: 10, selectType: 'include', ids: ['n1'] },
            undefined,
            undefined
        );
    });
});
