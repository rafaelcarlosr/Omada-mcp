import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
type In<S extends z.ZodTypeAny> = z.input<S>;

const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');
const portNumberSchema = z.number().int().min(1);

/** A switch port chosen for DHCP snooping. */
export const snoopPortSchema = z.object({ port: portNumberSchema }).strict();
/** A switch port chosen for ARP detection: function 0 dynamic ARP inspection, 1 IP source guard, 2 both. */
export const arpPortSchema = z.object({ port: portNumberSchema, function: z.union([z.literal(0), z.literal(1), z.literal(2)]).optional() }).strict();
/** A static IP-MAC-port binding (IMPB) used by ARP detection. */
export const impbSchema = z
    .object({
        port: snoopPortSchema,
        ip: z.string().ip({ version: 'v4' }),
        mac: macSchema,
        vlan: z.number().int().min(1).max(4094),
        clientName: z.string().trim().min(1).optional(),
    })
    .strict();

export const dhcpSnoopingEntryPayloadSchema = z.object({ switchMac: macSchema, ports: z.array(snoopPortSchema).min(1) }).strict();
export const dhcpSnoopingUpdatePayloadSchema = z.object({ ports: z.array(snoopPortSchema).min(1) }).strict();
/** 6.3 refuses ports on creation (-39837 "The device ports selected must be empty"); set them with an update. */
export const arpDetectionEntryPayloadSchema = z.object({ switchMac: macSchema, impbs: z.array(impbSchema).default([]) }).strict();
export const arpDetectionUpdatePayloadSchema = z
    .object({ ports: z.array(arpPortSchema).optional(), impbs: z.array(impbSchema).optional() })
    .strict()
    .refine((value) => value.ports !== undefined || value.impbs !== undefined, 'Send ports, impbs or both.');
export const arpDetectionStatusPayloadSchema = schemas.arpDetectStatusVOSchema;
export const dhcpSnoopingStatusPayloadSchema = schemas.dhcpSnoopStatusVOSchema;

/**
 * Switch ARP detection (dynamic ARP inspection, IP source guard, IMPB) and DHCP snooping, from the 04.6
 * security settings. Every route is verified against docs/openapi (see tests/omadaClient/switchSecurity.test.ts).
 */
export class SwitchSecurityOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async sitePath(siteId: string | undefined, suffix: string): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        return this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
    }

    private async send(method: Method, siteId: string | undefined, suffix: string, body: unknown, customHeaders?: CustomHeaders): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix);
        const config = body === undefined ? { method, url } : { method, url, data: body };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    private async list(siteId: string | undefined, suffix: string, customHeaders?: CustomHeaders): Promise<unknown[]> {
        return await this.request.fetchPaginated<unknown>(await this.sitePath(siteId, suffix), {}, customHeaders);
    }

    // ---- ARP detection ----
    public async getArpDetectionStatus(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/arpDetects/status', undefined, h);
    }
    public async setArpDetectionStatus(payload: In<typeof arpDetectionStatusPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PATCH', siteId, '/arpDetects/status', arpDetectionStatusPayloadSchema.parse(payload), h);
    }
    public async listArpDetections(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/arpDetects', h);
    }
    public async listArpDetectionSwitches(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/switches/supportArpDetect', h);
    }
    /** The networks and VLANs on each port and LAG of one switch (a read, although the route is a POST). */
    public async getArpDetectionPortVlans(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/arpDetects/portLagVlans', { mac: macSchema.parse(switchMac) }, h);
    }
    public async createArpDetection(payload: In<typeof arpDetectionEntryPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const { switchMac, impbs } = arpDetectionEntryPayloadSchema.parse(payload);
        const body = { devices: [schemas.deviceVOSchema.parse({ mac: switchMac, ports: [], impbs })] };
        return await this.send('POST', siteId, '/arpDetects', body, h);
    }
    public async updateArpDetection(
        entryId: string,
        payload: In<typeof arpDetectionUpdatePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = arpDetectionUpdatePayloadSchema.parse(payload);
        return await this.send('PATCH', siteId, `/arpDetects/${encodeURIComponent(idSchema.parse(entryId))}`, body, h);
    }
    public async deleteArpDetection(entryId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/arpDetects/${encodeURIComponent(idSchema.parse(entryId))}`, undefined, h);
    }

    // ---- DHCP snooping ----
    public async getDhcpSnoopingStatus(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/dhcpSnoops/status', undefined, h);
    }
    public async setDhcpSnoopingStatus(payload: In<typeof dhcpSnoopingStatusPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PATCH', siteId, '/dhcpSnoops/status', dhcpSnoopingStatusPayloadSchema.parse(payload), h);
    }
    public async listDhcpSnooping(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/dhcpSnoops', h);
    }
    public async listDhcpSnoopingSwitches(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/switches/supportDhcpSnoop', h);
    }
    /** IP-MAC bindings DHCP snooping learned on chosen ports of one switch (a read, although the route is a POST). */
    public async getDhcpSnoopingBindings(switchMac: string, ports: number[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = {
            mac: macSchema.parse(switchMac),
            ports: z
                .array(portNumberSchema)
                .min(1)
                .parse(ports)
                .map((port) => ({ port })),
        };
        return await this.send('POST', siteId, '/dhcpSnoops/impbs', body, h);
    }
    public async createDhcpSnooping(payload: In<typeof dhcpSnoopingEntryPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const { switchMac, ports } = dhcpSnoopingEntryPayloadSchema.parse(payload);
        return await this.send('POST', siteId, '/dhcpSnoops', { devices: [schemas.deviceVOSchema.parse({ mac: switchMac, ports })] }, h);
    }
    public async updateDhcpSnooping(
        entryId: string,
        payload: In<typeof dhcpSnoopingUpdatePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = dhcpSnoopingUpdatePayloadSchema.parse(payload);
        return await this.send('PATCH', siteId, `/dhcpSnoops/${encodeURIComponent(idSchema.parse(entryId))}`, body, h);
    }
    public async deleteDhcpSnooping(entryId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/dhcpSnoops/${encodeURIComponent(idSchema.parse(entryId))}`, undefined, h);
    }
}
