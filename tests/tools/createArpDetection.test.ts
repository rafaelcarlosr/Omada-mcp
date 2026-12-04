import { describe, expect, it, vi } from 'vitest';

import { registerCreateArpDetectionTool } from '../../src/tools/createArpDetection.js';
import { toolHarness } from '../helpers/toolHarness.js';

const SW = 'AA-BB-CC-DD-EE-01';
const switches = [{ mac: SW, unSelectedablePorts: [{ port: 8 }] }];
const impb = { port: { port: 5 }, ip: '192.0.2.10', mac: '02-00-00-00-00-01', vlan: 1 };

describe('tools/createArpDetection', () => {
    it('previews, then creates once and verifies the entry, leaving bindings unverified', async () => {
        const entries: Record<string, unknown>[] = [];
        const fake = {
            listArpDetectionSwitches: vi.fn().mockResolvedValue(switches),
            listArpDetections: vi.fn(async () => entries),
            createArpDetection: vi.fn((body: { switchMac: string }) => {
                entries.push({ id: 'a1', mac: body.switchMac, ports: [], impbs: [] });
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateArpDetectionTool, fake);
        await expect(harness.invoke({ switchMac: SW, impbs: [impb] })).resolves.toMatchObject({ status: 'planned' });
        const applied = await harness.invoke({ switchMac: SW, impbs: [impb], dryRun: false });
        expect(applied.status).not.toBe('planned');
        expect(fake.createArpDetection).toHaveBeenCalledWith({ switchMac: SW, impbs: [impb] }, undefined, undefined);
        await expect(harness.invoke({ switchMac: SW })).rejects.toThrow('already has an ARP detection entry (a1)');
    });

    it('creates without bindings and refuses a binding on an uplink port', async () => {
        const entries: Record<string, unknown>[] = [];
        const fake = {
            listArpDetectionSwitches: vi.fn().mockResolvedValue(switches),
            listArpDetections: vi.fn(async () => entries),
            createArpDetection: vi.fn(() => {
                entries.push({ id: 'a1', mac: SW, ports: [] });
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateArpDetectionTool, fake);
        await expect(harness.invoke({ switchMac: SW, impbs: [{ ...impb, port: { port: 8 } }], dryRun: false })).rejects.toThrow('Ports 8');
        await expect(harness.invoke({ switchMac: SW, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
    });
});
