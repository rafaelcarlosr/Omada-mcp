import { describe, expect, it, vi } from 'vitest';

import { registerAddRfPlanningExcludedApsTool } from '../../src/tools/addRfPlanningExcludedAps.js';
import { toolHarness } from '../helpers/toolHarness.js';

const AP1 = 'AA-BB-CC-DD-EE-01';
const AP2 = 'AA-BB-CC-DD-EE-02';

describe('tools/addRfPlanningExcludedAps', () => {
    function fakeClient(excluded: string[]) {
        return {
            listDevices: vi.fn().mockResolvedValue([
                { mac: AP1, name: 'ap1', type: 'ap', model: 'EAP610', status: 14 },
                { mac: AP2, name: 'ap2', type: 'ap' },
                { mac: 'AA-BB-CC-DD-EE-03', type: 'switch' },
            ]),
            listRfPlanningExcludedAps: vi.fn(async () => excluded.map((mac) => ({ mac }))),
            addRfPlanningExcludedAps: vi.fn((macs: string[]) => {
                excluded.push(...macs);
                return Promise.resolve(undefined);
            }),
        };
    }

    it('previews, adds only the missing APs and verifies them', async () => {
        const fake = fakeClient([AP2]);
        const harness = toolHarness(registerAddRfPlanningExcludedApsTool, fake);
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:01', AP2] })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { aps: [{ mac: AP1, name: 'ap1' }, { mac: AP2 }], alreadyExcluded: [AP2] } },
        });
        expect(fake.addRfPlanningExcludedAps).not.toHaveBeenCalled();
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:01', AP2], siteId: 's1', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.addRfPlanningExcludedAps).toHaveBeenCalledWith([AP1], 's1', undefined);
        await expect(harness.invoke({ apMacs: [AP1], dryRun: false })).resolves.toMatchObject({ result: { noOp: true } });
        expect(fake.addRfPlanningExcludedAps).toHaveBeenCalledTimes(1);
    });

    it('refuses MACs that are not access points of the site', async () => {
        const fake = fakeClient([]);
        await expect(toolHarness(registerAddRfPlanningExcludedApsTool, fake).invoke({ apMacs: ['AA-BB-CC-DD-EE-03'] })).rejects.toThrow(
            'No access point with MAC'
        );
        expect(fake.listRfPlanningExcludedAps).not.toHaveBeenCalled();
    });
});
