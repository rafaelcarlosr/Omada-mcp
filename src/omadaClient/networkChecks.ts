import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

const idSchema = z.string().trim().min(1, 'An identifier is required.');
const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');

/** VLANs to check port support for: 1-4094, at least one. */
export const vlanIdsSchema = z.array(z.number().int().min(1).max(4094)).min(1, 'At least one VLAN is required.').max(4094);
/** Devices and the VLAN (vlanType 0, with vlan) or VLAN list (vlanType 1, with vlans) a network would carry. */
export const networkDevicePortsQuerySchema = schemas.selectMacsWithVlanVOSchema
    .extend({ macs: z.array(macSchema).min(1, 'At least one device MAC is required.'), vlanType: z.union([z.literal(0), z.literal(1)]) })
    .superRefine((value, ctx) => {
        if (value.vlanType === 0 && value.vlan === undefined)
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vlan'], message: 'vlanType 0 needs vlan.' });
        if (value.vlanType === 1 && !value.vlans) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vlans'], message: 'vlanType 1 needs vlans.' });
    });
/** A proposed LAN network (official LanNetworkOpenApiV3VO) to validate. */
export const lanNetworkCheckSchema = schemas.lanNetworkOpenApiV3VOSchema;

/**
 * Checks of the network creation flow (04.3) that write nothing: which switch ports support VLANs, the port state of
 * chosen devices for a VLAN, and validation of a proposed network. The flow's confirm steps, which create or change
 * networks, are not exposed. Every route is verified against docs/openapi (see tests/omadaClient/networkChecks.test.ts).
 */
export class NetworkCheckOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async send(method: 'POST', siteId: string | undefined, suffix: string, body: unknown, customHeaders?: CustomHeaders): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const url = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>({ method, url, data: body }, true, customHeaders));
    }

    /** Per device: whether each port can carry the VLANs. */
    public async checkVlanPortSupport(vlanIds: number[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/networks/device-support-ports', { vlanIds: vlanIdsSchema.parse(vlanIds) }, h);
    }
    /** Port state (native network, downlinks, editability) of the devices for a new network's VLAN. */
    public async listNewNetworkDevicePorts(
        query: z.input<typeof networkDevicePortsQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, '/networks/devices/ports', networkDevicePortsQuerySchema.parse(query), h);
    }
    /** Port state of the devices for an existing network with a changed VLAN. */
    public async listNetworkChangeDevicePorts(
        networkId: string,
        query: z.input<typeof networkDevicePortsQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/networks/${seg(networkId)}/devices/ports`, networkDevicePortsQuerySchema.parse(query), h);
    }
    /** Validates a new network; answers the normalized network, or an error such as -33500 (name in use). */
    public async checkNewLanNetwork(payload: z.input<typeof lanNetworkCheckSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/networks/param-check', lanNetworkCheckSchema.parse(payload), h);
    }
    /** Validates a change to an existing network. */
    public async checkLanNetworkChange(
        networkId: string,
        payload: z.input<typeof lanNetworkCheckSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/networks/${seg(networkId)}/param-check`, lanNetworkCheckSchema.parse(payload), h);
    }
}

function seg(value: string): string {
    return encodeURIComponent(idSchema.parse(value));
}
