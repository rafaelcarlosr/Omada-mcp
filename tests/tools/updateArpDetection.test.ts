import { describe, expect, it, vi } from 'vitest';

import { registerUpdateArpDetectionTool } from '../../src/tools/updateArpDetection.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateArpDetection', () => {
    it('sends ports with their function and verifies the port numbers', async () => {
        const entry: Record<string, unknown> = { id: 'a1', mac: 'AA-BB-CC-DD-EE-01', ports: [], unSelectedablePorts: [{ port: 8 }] };
        const fake = {
            listArpDetections: vi.fn(async () => [entry]),
            updateArpDetection: vi.fn((_id: string, body: { ports?: { port: number }[] }) => {
                if (body.ports) entry.ports = body.ports.map(({ port }) => ({ port }));
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerUpdateArpDetectionTool, fake);
        await expect(harness.invoke({ entryId: 'a1', ports: [{ port: 5, function: 2 }] })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ entryId: 'a1', ports: [{ port: 5, function: 2 }], dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.updateArpDetection).toHaveBeenCalledWith('a1', { ports: [{ port: 5, function: 2 }] }, undefined, undefined);
        const impb = { port: { port: 5 }, ip: '192.0.2.10', mac: '02-00-00-00-00-01', vlan: 1 };
        await harness.invoke({ entryId: 'a1', impbs: [impb], dryRun: false });
        expect(fake.updateArpDetection).toHaveBeenLastCalledWith('a1', { impbs: [impb] }, undefined, undefined);
        await expect(harness.invoke({ entryId: 'a1', ports: [{ port: 8 }], dryRun: false })).rejects.toThrow('Ports 8');
        await expect(harness.invoke({ entryId: 'a1' })).rejects.toThrow('Send ports, impbs or both.');
        await expect(harness.invoke({ entryId: 'nope', ports: [{ port: 2 }] })).rejects.toThrow('No ARP detection entry');
    });
});
