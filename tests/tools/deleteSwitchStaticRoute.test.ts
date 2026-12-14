import { describe, expect, it, vi } from 'vitest';

import { registerDeleteSwitchStaticRouteTool } from '../../src/tools/deleteSwitchStaticRoute.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteSwitchStaticRoute', () => {
    it('previews, then deletes once and verifies it is gone', async () => {
        let routes: Record<string, unknown>[] = [{ id: 'r1', destinations: ['198.51.100.0/24'] }];
        const fake = {
            listSwitchStaticRoutes: vi.fn(async () => routes),
            deleteSwitchStaticRoute: vi.fn(() => {
                routes = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteSwitchStaticRouteTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', routeId: 'r1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', routeId: 'r1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteSwitchStaticRoute).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'r1', undefined, undefined);
    });
});
