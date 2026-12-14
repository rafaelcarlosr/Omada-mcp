import { describe, expect, it, vi } from 'vitest';

import { registerMoveApsToSiteTool } from '../../src/tools/moveApsToSite.js';
import { toolHarness } from '../helpers/toolHarness.js';

const ap = { mac: 'AA-BB-CC-DD-EE-01', name: 'ap', model: 'EAP610', status: 14 };

describe('tools/moveApsToSite', () => {
    it('checks both sites, previews, then moves once and verifies the APs in the target site', async () => {
        const sites: Record<string, unknown[]> = { src: [ap], dst: [] };
        const fake = {
            listDevices: vi.fn(async (site?: string) => sites[site ?? 'src']),
            listSites: vi.fn().mockResolvedValue([
                { siteId: 'src', name: 'Source' },
                { siteId: 'dst', name: 'Target' },
            ]),
            moveApsToSite: vi.fn(() => {
                sites.dst = [{ ...ap, mac: 'aa:bb:cc:dd:ee:01' }];
                sites.src = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerMoveApsToSiteTool, fake);
        const args = { apMacs: ['aa-bb-cc-dd-ee-01'], targetSiteId: 'dst', siteId: 'src' };
        await expect(harness.invoke(args)).resolves.toMatchObject({
            status: 'planned',
            result: { target: { siteId: 'dst', name: 'Target' }, aps: [{ mac: 'AA-BB-CC-DD-EE-01', model: 'EAP610' }] },
        });
        expect(fake.moveApsToSite).not.toHaveBeenCalled();
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.moveApsToSite).toHaveBeenCalledWith({ targetSite: 'dst', apMacs: ['AA-BB-CC-DD-EE-01'] }, 'src', undefined);
    });

    it('refuses an unknown target, the source site itself and an AP from elsewhere', async () => {
        const fake = {
            listDevices: vi.fn().mockResolvedValue([ap, { name: 'no mac' }]),
            listSites: vi.fn().mockResolvedValue([{ siteId: 'src', name: 'Source' }]),
            moveApsToSite: vi.fn(),
        };
        const harness = toolHarness(registerMoveApsToSiteTool, fake);
        await expect(harness.invoke({ apMacs: [ap.mac], targetSiteId: 'nope', siteId: 'src' })).rejects.toThrow('does not exist');
        await expect(harness.invoke({ apMacs: [ap.mac], targetSiteId: 'src', siteId: 'src' })).rejects.toThrow('is the source site');
        await expect(harness.invoke({ apMacs: ['AA-BB-CC-DD-EE-09'], targetSiteId: 'src' })).rejects.toThrow('No device with MAC');
        expect(fake.moveApsToSite).not.toHaveBeenCalled();
    });
});
