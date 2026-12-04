import { describe, expect, it, vi } from 'vitest';

import { registerUpdateSwitchStaticRouteTool } from '../../src/tools/updateSwitchStaticRoute.js';
import { toolHarness } from '../helpers/toolHarness.js';

const route = { ipVersion: 0, status: false, destinations: ['198.51.100.0/24'], nextHopIp: '192.0.2.1', distance: 210, description: 'x' };

describe('tools/updateSwitchStaticRoute', () => {
    it('previews, then replaces the route once and verifies', async () => {
        let current: Record<string, unknown> = { id: 'r1', ...route, distance: 200 };
        const fake = {
            listSwitchStaticRoutes: vi.fn(async () => [current]),
            updateSwitchStaticRoute: vi.fn((_mac: string, _id: string, body: typeof route) => {
                current = { id: 'r1', ...body };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerUpdateSwitchStaticRouteTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', routeId: 'r1', ...route })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', routeId: 'r1', ...route, dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.updateSwitchStaticRoute).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'r1', route, undefined, undefined);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', routeId: 'nope', ...route })).rejects.toThrow('No switch static route');
    });
});
