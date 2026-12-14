import { describe, expect, it, vi } from 'vitest';

import { registerCreateDhcpSnoopingTool } from '../../src/tools/createDhcpSnooping.js';
import { toolHarness } from '../helpers/toolHarness.js';

const SW = 'AA-BB-CC-DD-EE-01';
const switches = [{ mac: SW, unSelectedablePorts: [{ port: 1 }, { port: 8 }] }];

describe('tools/createDhcpSnooping', () => {
    it('previews, then creates once and verifies the entry', async () => {
        const entries: Record<string, unknown>[] = [];
        const fake = {
            listDhcpSnoopingSwitches: vi.fn().mockResolvedValue(switches),
            listDhcpSnooping: vi.fn(async () => entries),
            createDhcpSnooping: vi.fn((body: { switchMac: string; ports: { port: number }[] }) => {
                entries.push({ id: 'd1', mac: body.switchMac, ports: [...body.ports].reverse() });
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateDhcpSnoopingTool, fake);
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', ports: [3, 2] })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', ports: [3, 2], dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createDhcpSnooping).toHaveBeenCalledWith({ switchMac: SW, ports: [{ port: 3 }, { port: 2 }] }, undefined, undefined);
        await expect(harness.invoke({ switchMac: SW, ports: [4] })).rejects.toThrow('already has a DHCP snooping entry (d1)');
    });

    it('refuses uplink ports before any request', async () => {
        const fake = {
            listDhcpSnoopingSwitches: vi.fn().mockResolvedValue(switches),
            listDhcpSnooping: vi.fn().mockResolvedValue([]),
            createDhcpSnooping: vi.fn(),
        };
        await expect(toolHarness(registerCreateDhcpSnoopingTool, fake).invoke({ switchMac: SW, ports: [8], dryRun: false })).rejects.toThrow(
            'Ports 8'
        );
        expect(fake.createDhcpSnooping).not.toHaveBeenCalled();
    });
});
