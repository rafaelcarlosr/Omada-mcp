import { describe, expect, it, vi } from 'vitest';

import { checkNetworkFields, refuseBuiltInProfile, switchProfileSpec, writableProfile } from '../../src/tools/switchProfileShared.js';

describe('tools/switchProfileShared', () => {
    it('lists every profile of the site', async () => {
        const client = { listSwitchProfiles: vi.fn().mockResolvedValue({ data: [] }) };
        await switchProfileSpec(client as never, 's1', undefined).list();
        expect(client.listSwitchProfiles).toHaveBeenCalledWith(1, 1000, 's1', undefined);
    });

    it('refuses built-in profiles', () => {
        expect(() => refuseBuiltInProfile({ name: 'All', type: 0 })).toThrow('built-in');
        expect(() => refuseBuiltInProfile({ name: 'Disable', type: 1 })).toThrow('built-in');
        expect(() => refuseBuiltInProfile({ name: 'x', type: 2, prohibitModify: true })).toThrow('built-in');
        expect(() => refuseBuiltInProfile({ name: 'x', type: 2 })).not.toThrow();
    });

    it('keeps only writable fields', () => {
        expect(writableProfile({ id: 'p1', name: 'x', type: 2, poe: 1, flag: 0 })).toEqual({ name: 'x', poe: 1 });
    });

    it('needs vlanConfigEnable for network fields', () => {
        expect(() => checkNetworkFields({ networkTagsSetting: 0 }, false)).toThrow('vlanConfigEnable: true');
        expect(() => checkNetworkFields({ untagNetworkIds: ['n1'] }, undefined)).toThrow('untagNetworkIds');
        expect(() => checkNetworkFields({ untagNetworkIds: [], name: 'x' }, false)).not.toThrow();
        expect(() => checkNetworkFields({ networkTagsSetting: 2, tagNetworkIds: ['n1'] }, true)).not.toThrow();
    });
});
