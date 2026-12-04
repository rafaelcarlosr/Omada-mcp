import { describe, expect, it, vi } from 'vitest';

import { registerUpdateSwitchVrfTool } from '../../src/tools/updateSwitchVrf.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateSwitchVrf', () => {
    it('previews, then applies once and verifies; needs a field', async () => {
        const vrf: Record<string, unknown> = { id: 'v1', vrf: 'LAB', ipv6Enable: false };
        const fake = {
            listSwitchVrfs: vi.fn(async () => [vrf]),
            updateSwitchVrf: vi.fn((_mac: string, _id: string, body: Record<string, unknown>) => {
                Object.assign(vrf, body);
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerUpdateSwitchVrfTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrfId: 'v1', ipv6Enable: true })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrfId: 'v1', ipv6Enable: true, dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.updateSwitchVrf).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'v1', { ipv6Enable: true }, undefined, undefined);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', vrfId: 'v1' })).rejects.toThrow('Send vrf, ipv6Enable or both.');
    });
});
