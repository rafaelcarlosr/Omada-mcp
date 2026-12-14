import { describe, expect, it, vi } from 'vitest';

import { registerUpdateSwitchProfileTool } from '../../src/tools/updateSwitchProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

const current = {
    id: 'p1',
    type: 2,
    flag: 2,
    name: 'p',
    poe: 2,
    dot1x: 2,
    portIsolationEnable: false,
    lldpMedEnable: true,
    bandWidthCtrlType: 0,
    spanningTreeEnable: true,
    loopbackDetectEnable: false,
    vlanConfigEnable: false,
    networkTagsSetting: 2,
    untagNetworkIds: [],
};

describe('tools/updateSwitchProfile', () => {
    it('merges changes into the current profile and verifies', async () => {
        const rows: Record<string, unknown>[] = [{ ...current }, { id: 'all', type: 0, name: 'All' }];
        const fake = {
            listSwitchProfiles: vi.fn(() => ({ data: rows })),
            updateSwitchProfile: vi.fn((_id: string, body: Record<string, unknown>) => {
                Object.assign(rows[0] as object, body);
            }),
        };
        const harness = toolHarness(registerUpdateSwitchProfileTool, fake);
        await expect(harness.invoke({ profileId: 'p1', changes: {} })).rejects.toThrow('at least one field');
        await expect(harness.invoke({ profileId: 'all', changes: { poe: 1 } })).rejects.toThrow('built-in');
        await expect(harness.invoke({ profileId: 'p1', changes: { networkTagsSetting: 1 } })).rejects.toThrow('vlanConfigEnable');
        await expect(harness.invoke({ profileId: 'p1', changes: { portIsolationEnable: true } })).resolves.toMatchObject({ status: 'planned' });
        await expect(
            harness.invoke({ profileId: 'p1', changes: { vlanConfigEnable: true, networkTagsSetting: 1 }, dryRun: false })
        ).resolves.toMatchObject({ status: 'verified' });
        const body = fake.updateSwitchProfile.mock.calls[0]?.[1] as Record<string, unknown>;
        expect(body).toMatchObject({ name: 'p', vlanConfigEnable: true, networkTagsSetting: 1, untagNetworkIds: [] });
        expect(body).not.toHaveProperty('id');
        expect(body).not.toHaveProperty('type');
    });
});
