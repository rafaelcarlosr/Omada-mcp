import type { OmadaClient } from '../omadaClient/index.js';
import type { CustomHeaders } from '../types/index.js';
import type { RecordLike, ResourceSpec } from './resourceMutationShared.js';

/** Static routes of one switch; destinations are compared sorted, and description is not unique. */
export function staticRouteSpec(
    client: Pick<OmadaClient, 'listSwitchStaticRoutes'>,
    switchMac: string,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return {
        label: 'switch static route',
        list: () => client.listSwitchStaticRoutes(switchMac, siteId, h),
        nameKey: null,
        normalize: (record) =>
            Array.isArray(record.destinations) ? { ...record, destinations: [...record.destinations].map(String).sort() } : record,
    };
}

/** The route as verified: destinations sorted like the normalised readback. */
export function routeView(route: RecordLike & { destinations: string[] }): RecordLike {
    return { ...route, destinations: [...route.destinations].sort() };
}

/** Warnings for a route that is enabled; a default route can take over the switch's own management path. */
export function routeWarnings(route: { status: boolean; destinations: string[] }): string[] {
    if (!route.status) return [];
    const warnings = ['This route is enabled: the switch forwards matching traffic to nextHopIp as soon as it applies the change.'];
    if (route.destinations.some((destination) => /^(0\.0\.0\.0\/0|::\/0)$/.test(destination.trim()))) {
        warnings.push(
            'A default route (0.0.0.0/0 or ::/0) can replace the path to the controller and cut the switch off; prefer adding it disabled first.'
        );
    }
    return warnings;
}

/** VRFs of one switch, named by vrf. Switches without VRF support refuse the list, so writes stop before sending. */
export function vrfSpec(
    client: Pick<OmadaClient, 'listSwitchVrfs'>,
    switchMac: string,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return { label: 'switch VRF', list: () => client.listSwitchVrfs(switchMac, siteId, h), nameKey: 'vrf' };
}
