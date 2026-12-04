import { describe, expect, it, vi } from 'vitest';

import { registerCreateSwitchVrfTool } from '../../src/tools/createSwitchVrf.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createSwitchVrf', () => {
    it('previews, then creates once and verifies', async () => {
        const vrfs: Record<string, unknown>[] = [];
        const fake = {
            listSwitchVrfs: vi.fn(async () => vrfs),
            createSwitchVrf: vi.fn((_mac: string, body: { vrf: string; ipv6Enable: boolean }) => {
                vrfs.push({ id: 'v1', ...body, ipv4Enable: true });
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateSwitchVrfTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrf: 'LAB', ipv6Enable: false })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrf: 'LAB', ipv6Enable: false, dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrf: 'LAB', ipv6Enable: true })).rejects.toThrow();
    });

    it('sends nothing to a switch that refuses the VRF list', async () => {
        const fake = { listSwitchVrfs: vi.fn().mockRejectedValue(new Error('The device does not support this feature.')), createSwitchVrf: vi.fn() };
        await expect(
            toolHarness(registerCreateSwitchVrfTool, fake).invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrf: 'LAB', ipv6Enable: false, dryRun: false })
        ).rejects.toThrow('does not support');
        expect(fake.createSwitchVrf).not.toHaveBeenCalled();
    });
});
