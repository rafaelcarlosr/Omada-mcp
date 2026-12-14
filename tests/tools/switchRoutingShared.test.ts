import { describe, expect, it, vi } from 'vitest';

import { routeView, routeWarnings, staticRouteSpec, vrfSpec } from '../../src/tools/switchRoutingShared.js';

describe('tools/switchRoutingShared', () => {
    it('lists routes and VRFs of one switch', async () => {
        const client = { listSwitchStaticRoutes: vi.fn().mockResolvedValue([]), listSwitchVrfs: vi.fn().mockResolvedValue([]) };
        await staticRouteSpec(client, 'M', 's', undefined).list();
        await vrfSpec(client, 'M', 's', undefined).list();
        expect(client.listSwitchStaticRoutes).toHaveBeenCalledWith('M', 's', undefined);
        expect(client.listSwitchVrfs).toHaveBeenCalledWith('M', 's', undefined);
        expect(vrfSpec(client, 'M', undefined, undefined).nameKey).toBe('vrf');
    });

    it('sorts destinations for comparison', () => {
        const spec = staticRouteSpec({ listSwitchStaticRoutes: vi.fn() }, 'M', undefined, undefined);
        expect(spec.normalize?.({ destinations: ['b', 'a'] })).toEqual({ destinations: ['a', 'b'] });
        expect(spec.normalize?.({ id: 'x' })).toEqual({ id: 'x' });
        expect(routeView({ destinations: ['b', 'a'], status: true })).toEqual({ destinations: ['a', 'b'], status: true });
    });

    it('warns about enabled and default routes', () => {
        expect(routeWarnings({ status: false, destinations: ['0.0.0.0/0'] })).toEqual([]);
        expect(routeWarnings({ status: true, destinations: ['198.51.100.0/24'] })).toHaveLength(1);
        expect(routeWarnings({ status: true, destinations: ['::/0'] })).toHaveLength(2);
    });
});
