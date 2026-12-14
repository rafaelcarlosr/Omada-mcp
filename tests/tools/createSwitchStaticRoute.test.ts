import { describe, expect, it, vi } from 'vitest';

import { registerCreateSwitchStaticRouteTool } from '../../src/tools/createSwitchStaticRoute.js';
import { toolHarness } from '../helpers/toolHarness.js';

const route = { ipVersion: 0, status: false, destinations: ['203.0.113.0/24', '198.51.100.0/24'], nextHopIp: '192.0.2.1', distance: 200 };

describe('tools/createSwitchStaticRoute', () => {
    it('previews with warnings, then creates once and verifies', async () => {
        const routes: Record<string, unknown>[] = [];
        const fake = {
            listSwitchStaticRoutes: vi.fn(async () => routes),
            createSwitchStaticRoute: vi.fn((_mac: string, body: typeof route) => {
                routes.push({ id: 'r1', ...body, destinations: [...body.destinations].reverse() });
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateSwitchStaticRouteTool, fake);
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', ...route, status: true, destinations: ['0.0.0.0/0'] })).resolves.toMatchObject({
            status: 'planned',
            result: { warnings: [expect.any(String), expect.stringContaining('default route')] },
        });
        await expect(harness.invoke({ switchMac: 'aa:bb:cc:dd:ee:01', ...route, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createSwitchStaticRoute).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', route, undefined, undefined);
    });

    it('refuses a destination of the other IP version before any request', async () => {
        const fake = { listSwitchStaticRoutes: vi.fn(), createSwitchStaticRoute: vi.fn() };
        await expect(
            toolHarness(registerCreateSwitchStaticRouteTool, fake).invoke({
                switchMac: 'AA-BB-CC-DD-EE-01',
                ...route,
                destinations: ['2001:db8::/32'],
            })
        ).rejects.toThrow('Destination must be IPv4');
        expect(fake.listSwitchStaticRoutes).not.toHaveBeenCalled();
    });
});
