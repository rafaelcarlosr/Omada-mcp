import { describe, expect, it, vi } from 'vitest';

import { registerCreateSiteSsidTool } from '../../src/tools/createSiteSsid.js';
import { toolHarness } from '../helpers/toolHarness.js';

const payload = {
    name: 'lab',
    deviceType: 1,
    ssidEnable: false,
    chooseDevices: 0,
    band: 3,
    guestNetEnable: false,
    security: 3,
    broadcast: false,
    vlanEnable: false,
    pskSetting: { securityKey: 'labTestKey12345', versionPsk: 2, encryptionPsk: 3, gikRekeyPskEnable: false },
    mloEnable: false,
    pmfMode: 3,
    enable11r: false,
    hidePwd: false,
};

describe('tools/createSiteSsid', () => {
    it('previews, creates once and verifies by detail (deviceType reads back as 3)', async () => {
        const rows: Record<string, unknown>[] = [];
        const fake = {
            listSiteSsids: vi.fn(() => Promise.resolve(rows)),
            getSsidConfig: vi.fn(() => Promise.resolve({ ...payload, id: 'x1', ssidId: 'x1', deviceType: 3 })),
            createSiteSsid: vi.fn(() => {
                rows.push({ id: 'x1', ssidId: 'x1', name: 'lab' });
                return Promise.resolve({ id: 'x1' });
            }),
        };
        const harness = toolHarness(registerCreateSiteSsidTool, fake);
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned' });
        const applied = await harness.invoke({ payload, dryRun: false });
        expect(applied).toMatchObject({ status: 'verified' });
        expect(JSON.stringify(applied)).not.toContain('labTestKey12345');
        expect(fake.createSiteSsid).toHaveBeenCalledWith(payload, undefined, undefined);
        await expect(harness.invoke({ payload: { ...payload, chooseDevices: undefined } })).rejects.toThrow('chooseDevices');
    });
});
