import { describe, expect, it, vi } from 'vitest';

import { registerCreateSwitchProfileTool } from '../../src/tools/createSwitchProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

const payload = {
    name: 'p',
    poe: 2,
    dot1x: 2,
    portIsolationEnable: false,
    lldpMedEnable: true,
    bandWidthCtrlType: 0,
    spanningTreeEnable: true,
    loopbackDetectEnable: false,
    untagNetworkIds: [],
};

describe('tools/createSwitchProfile', () => {
    it('previews, refuses ignored network fields and creates with readback', async () => {
        const rows: Record<string, unknown>[] = [];
        const fake = {
            listSwitchProfiles: vi.fn(() => ({ data: rows })),
            createSwitchProfile: vi.fn(() => {
                rows.push({ id: 'p1', type: 2, ...payload });
                return { id: 'p1' };
            }),
        };
        const harness = toolHarness(registerCreateSwitchProfileTool, fake);
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ payload: { ...payload, networkTagsSetting: 0 } })).rejects.toThrow('vlanConfigEnable: true');
        await expect(harness.invoke({ payload, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createSwitchProfile).toHaveBeenCalledTimes(1);
    });
});
