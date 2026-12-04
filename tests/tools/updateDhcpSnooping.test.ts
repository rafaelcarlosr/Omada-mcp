import { describe, expect, it, vi } from 'vitest';

import { registerUpdateDhcpSnoopingTool } from '../../src/tools/updateDhcpSnooping.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateDhcpSnooping', () => {
    it('previews, then replaces the ports once and verifies; refuses uplink ports', async () => {
        const entry = { id: 'd1', mac: 'AA-BB-CC-DD-EE-01', ports: [{ port: 2 }], unSelectedablePorts: [{ port: 8 }] };
        const fake = {
            listDhcpSnooping: vi.fn(async () => [entry]),
            updateDhcpSnooping: vi.fn((_id: string, body: { ports: { port: number }[] }) => {
                entry.ports = [...body.ports].reverse();
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerUpdateDhcpSnoopingTool, fake);
        await expect(harness.invoke({ entryId: 'd1', ports: [2, 3] })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ entryId: 'd1', ports: [2, 3], dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.updateDhcpSnooping).toHaveBeenCalledWith('d1', { ports: [{ port: 2 }, { port: 3 }] }, undefined, undefined);
        await expect(harness.invoke({ entryId: 'd1', ports: [8], dryRun: false })).rejects.toThrow('Ports 8');
        await expect(harness.invoke({ entryId: 'nope', ports: [2] })).rejects.toThrow('No DHCP snooping entry');
        expect(fake.updateDhcpSnooping).toHaveBeenCalledTimes(1);
    });
});
