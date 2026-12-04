import { describe, expect, it, vi } from 'vitest';

import { registerCreateVlanNetworksTool } from '../../src/tools/createVlanNetworks.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createVlanNetworks', () => {
    it('refuses taken VLANs, previews and creates with readback', async () => {
        const rows: Record<string, unknown>[] = [{ id: 'n0', vlan: 50, name: 'x_50' }];
        const fake = {
            listVlanPurposeNetworks: vi.fn(() => ({ data: rows })),
            createVlanNetworks: vi.fn(() => {
                rows.push({ id: 'n1', vlan: 200, name: 'v_200' }, { id: 'n2', vlan: 201, name: 'v_201' });
            }),
        };
        const harness = toolHarness(registerCreateVlanNetworksTool, fake);
        const payload = { name: 'v', vlans: '200-201', igmpSnoopEnable: false };
        await expect(harness.invoke({ payload: { ...payload, vlans: '50' } })).rejects.toThrow('VLAN 50 already');
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned', result: { planned: { 200: 'v_200', 201: 'v_201' } } });
        await expect(harness.invoke({ payload, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.listVlanPurposeNetworks).toHaveBeenCalledWith({ page: 1, pageSize: 1000 }, undefined, undefined);
        expect(fake.createVlanNetworks).toHaveBeenCalledTimes(1);
    });
});
