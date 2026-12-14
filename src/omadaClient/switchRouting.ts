import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type In<S extends z.ZodTypeAny> = z.input<S>;

const macPathSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');
const macListSchema = z.array(macPathSchema).min(1, 'At least one switch MAC is required.');
const vlanSchema = z.number().int().min(1).max(4094);
const cidrSchema = z
    .string()
    .trim()
    .refine((value) => {
        const [address, prefix, extra] = value.split('/');
        if (extra !== undefined || prefix === undefined || !/^\d{1,3}$/.test(prefix)) return false;
        const v4 = z.string().ip({ version: 'v4' }).safeParse(address).success;
        const v6 = z.string().ip({ version: 'v6' }).safeParse(address).success;
        return (v4 && Number(prefix) <= 32) || (v6 && Number(prefix) <= 128);
    }, 'Each destination is an address/prefix, such as 198.51.100.0/24.');

/** A static route: IPv4 (0) or IPv6 (1) destinations in CIDR form, a next hop of the same family and a distance 1-255. */
export const switchStaticRoutePayloadSchema = schemas.oswStaticRoutingConfigOpenApiVO03Schema
    .extend({
        ipVersion: z.union([z.literal(0), z.literal(1)]),
        destinations: z.array(cidrSchema).min(1).max(16),
        nextHopIp: z.string().ip(),
    })
    .superRefine((route, ctx) => {
        const version = route.ipVersion === 0 ? 'v4' : 'v6';
        const family = (value: string): boolean => z.string().ip({ version }).safeParse(value).success;
        if (!family(route.nextHopIp))
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['nextHopIp'], message: `nextHopIp must be IP${version} like ipVersion.` });
        route.destinations.forEach((destination, index) => {
            if (!family(destination.split('/')[0] ?? '')) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['destinations', index],
                    message: `Destination must be IP${version} like ipVersion.`,
                });
            }
        });
    });

/** A new VRF: a 1-15 character name; IPv4 is always on (the controller requires it). */
export const switchVrfCreatePayloadSchema = z
    .object({
        vrf: z.string().regex(/^(?!\.{1,2}$)[a-zA-Z0-9.\-_@+]{1,15}$/, 'A VRF name has 1-15 letters, digits or .-_@+.'),
        ipv6Enable: z.boolean(),
    })
    .strict();
export const switchVrfUpdatePayloadSchema = switchVrfCreatePayloadSchema
    .partial()
    .refine((value) => Object.keys(value).length > 0, 'Send vrf, ipv6Enable or both.');
/** Which spanning tree instance to read: stp 0 off, 1 STP, 2 RSTP, 3 MSTP (with id), 4 RPVST (with vlan). */
export const switchStpInstanceQuerySchema = schemas.stpInstanceDetailVO03Schema.extend({
    stp: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    vlan: vlanSchema.optional(),
});

/**
 * Per-switch routing and spanning tree (03-device and the routing table from 15-insight): static routes, VRFs,
 * the routing and OSPF neighbor tables, SDM usage, RPVST and STP instances, and network-to-port views.
 * Every route is verified against docs/openapi (see tests/omadaClient/switchRouting.test.ts).
 */
export class SwitchRoutingOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async sitePath(siteId: string | undefined, suffix: string): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        return this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
    }

    private async send(
        method: Method,
        siteId: string | undefined,
        suffix: string,
        body: unknown,
        customHeaders?: CustomHeaders,
        params?: Record<string, unknown>
    ): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix);
        const config = { method, url, ...(body === undefined ? {} : { data: body }), ...(params ? { params } : {}) };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    private async list(
        siteId: string | undefined,
        suffix: string,
        customHeaders?: CustomHeaders,
        params: Record<string, unknown> = {}
    ): Promise<unknown[]> {
        return await this.request.fetchPaginated<unknown>(await this.sitePath(siteId, suffix), params, customHeaders);
    }

    // ---- Tables and usage ----
    public async listSwitchRoutingTable(switchMac: string, siteId?: string, h?: CustomHeaders, searchKey?: string): Promise<unknown[]> {
        return await this.list(siteId, `/switches/${mac(switchMac)}/routingTable`, h, searchKey ? { searchKey } : {});
    }
    public async listSwitchOspfNeighbors(switchMac: string, siteId?: string, h?: CustomHeaders, searchKey?: string): Promise<unknown[]> {
        return await this.list(siteId, `/switches/${mac(switchMac)}/ospf-neighbors`, h, searchKey ? { searchKey } : {});
    }
    /** Hardware table entries in use per SDM category. */
    public async getSwitchSdmUsage(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/switches/${mac(switchMac)}/sdm-used`, undefined, h);
    }
    /** The SDM template a campus (L3) switch runs. */
    public async getSwitchL3SdmTemplate(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/switches/${mac(switchMac)}/l3-sdm-used`, undefined, h);
    }

    // ---- Spanning tree ----
    public async getSwitchRpvstInstances(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/switches/${mac(switchMac)}/rpvst-instances`, undefined, h);
    }
    /** RPVST instances of several switches (a read, although the route is a POST). */
    public async getSwitchesRpvstInstances(switchMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/switches/rpvst-instances', macListSchema.parse(switchMacs), h);
    }
    /** One spanning tree instance of a switch (a read, although the route is a POST). */
    public async getSwitchStpInstanceDetail(
        switchMac: string,
        query: In<typeof switchStpInstanceQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/switches/${mac(switchMac)}/stp/instance-detail`, switchStpInstanceQuerySchema.parse(query), h);
    }

    // ---- Static routes ----
    public async listSwitchStaticRoutes(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/switches/${mac(switchMac)}/staticRoutings`, h);
    }
    public async createSwitchStaticRoute(
        switchMac: string,
        payload: In<typeof switchStaticRoutePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/switches/${mac(switchMac)}/staticRoutings`, switchStaticRoutePayloadSchema.parse(payload), h);
    }
    public async updateSwitchStaticRoute(
        switchMac: string,
        routeId: string,
        payload: In<typeof switchStaticRoutePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = switchStaticRoutePayloadSchema.parse(payload);
        return await this.send('PUT', siteId, `/switches/${mac(switchMac)}/staticRoutings/${encodeURIComponent(idSchema.parse(routeId))}`, body, h);
    }
    public async deleteSwitchStaticRoute(switchMac: string, routeId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send(
            'DELETE',
            siteId,
            `/switches/${mac(switchMac)}/staticRoutings/${encodeURIComponent(idSchema.parse(routeId))}`,
            undefined,
            h
        );
    }

    // ---- VRFs ----
    public async listSwitchVrfs(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/switches/${mac(switchMac)}/vrfs`, h);
    }
    public async createSwitchVrf(
        switchMac: string,
        payload: In<typeof switchVrfCreatePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = schemas.oswVrfConfigOpenApiVO03Schema.parse({ ...switchVrfCreatePayloadSchema.parse(payload), ipv4Enable: true });
        return await this.send('POST', siteId, `/switches/${mac(switchMac)}/vrfs`, body, h);
    }
    public async updateSwitchVrf(
        switchMac: string,
        vrfId: string,
        payload: In<typeof switchVrfUpdatePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = schemas.oswVrfConfigOpenApiVO03Schema.parse(switchVrfUpdatePayloadSchema.parse(payload));
        return await this.send('PUT', siteId, `/switches/${mac(switchMac)}/vrfs/${encodeURIComponent(idSchema.parse(vrfId))}`, body, h);
    }
    public async deleteSwitchVrf(switchMac: string, vrfId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/switches/${mac(switchMac)}/vrfs/${encodeURIComponent(idSchema.parse(vrfId))}`, undefined, h);
    }

    // ---- Networks across switches ----
    /** Ports and LAGs of one switch that carry a network's VLAN, native, tagged or untagged. */
    public async getSwitchNetworkVlanPorts(switchMac: string, networkId: string, vlan: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const suffix = `/switches/${mac(switchMac)}/port-lag-networks/${encodeURIComponent(idSchema.parse(networkId))}/vlan/${encodeURIComponent(vlanSchema.parse(vlan))}`;
        return await this.send('GET', siteId, suffix, undefined, h);
    }
    /** Switches (with their ports) that carry a network's VLAN. */
    public async listNetworkVlanSwitches(networkId: string, vlan: number, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(
            siteId,
            `/networks/${encodeURIComponent(idSchema.parse(networkId))}/vlans/${encodeURIComponent(vlanSchema.parse(vlan))}/switches`,
            h
        );
    }
    /** Networks present on every one of the given switches (a read, although the route is a POST). */
    public async getSwitchesCommonNetworks(switchMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/switches/exist-network', { switchMacList: macListSchema.parse(switchMacs) }, h);
    }
    /** Health score buckets of several switches between two epoch-millisecond times. */
    public async getSwitchesHealthTimeline(switchMacs: string[], start: number, end: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const range = z
            .object({ start: z.number().int().nonnegative(), end: z.number().int().nonnegative() })
            .refine((value) => value.start < value.end, 'start must be before end.')
            .parse({ start, end });
        return await this.send('GET', siteId, '/switches/health/timeline', undefined, h, {
            macs: macListSchema.parse(switchMacs).join(','),
            ...range,
        });
    }
}

function mac(value: string): string {
    return encodeURIComponent(macPathSchema.parse(value));
}
