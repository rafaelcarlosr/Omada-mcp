import { describe, expect, it, vi } from 'vitest';

import { registerCheckVlanPortSupportTool } from '../../src/tools/checkVlanPortSupport.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/checkVlanPortSupport', () => {
    it('checks VLAN support per port', async () => {
        const fake = { checkVlanPortSupport: vi.fn().mockResolvedValue({ devicePortSupportVlan: {} }) };
        await expect(toolHarness(registerCheckVlanPortSupportTool, fake).invoke({ vlanIds: [10] })).resolves.toEqual({ devicePortSupportVlan: {} });
        expect(fake.checkVlanPortSupport).toHaveBeenCalledWith([10], undefined, undefined);
    });
});
