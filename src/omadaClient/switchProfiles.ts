import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const idSchema = z.string().trim().min(1, 'An identifier is required.');
const pageSchema = z.object({ page: z.number().int().min(1), pageSize: z.number().int().min(1).max(1000) }).strict();

/** A v2 switch profile. 6.3 answers -1 ("General error.") without untagNetworkIds, so it is required here. */
export const switchProfilePayloadSchema = schemas.lanProfileSettingOpenApiVOSchema.superRefine((profile, ctx) => {
    if (!profile.untagNetworkIds) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['untagNetworkIds'], message: 'untagNetworkIds is required (6.3 answers -1 without it).' });
    }
});
/** Expands a VLAN list such as "200,300-302" (no spaces, per the spec pattern) and checks every VLAN is 2-4094; at most 100 per call. */
export function expandVlanList(vlans: string): number[] {
    const out = new Set<number>();
    for (const part of vlans.split(',').map((item) => item.trim())) {
        const match = /^(\d+)(?:-(\d+))?$/.exec(part);
        if (!match) throw new Error(`"${part}" is not a VLAN or VLAN range.`);
        const start = Number(match[1]);
        const end = Number(match[2] ?? match[1]);
        if (start < 2 || end > 4094 || start > end) throw new Error(`VLAN range ${part} must be within 2-4094, low to high.`);
        if (out.size + end - start + 1 > 100) throw new Error('At most 100 VLANs per call.');
        for (let vlan = start; vlan <= end; vlan++) out.add(vlan);
    }
    return [...out].sort((a, b) => a - b);
}
export const createVlansPayloadSchema = schemas.createVLANsSchema.superRefine((payload, ctx) => {
    try {
        expandVlanList(payload.vlans);
    } catch (error) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['vlans'], message: (error as Error).message });
    }
});
export const networkSwitchQuerySchema = z
    .object({
        networkIds: z.array(idSchema).min(1, 'At least one network ID is required.'),
        page: z.number().int().min(1),
        pageSize: z.number().int().min(1).max(1000),
        searchKey: z.string().trim().min(1).optional(),
    })
    .strict();
export const nativeNetworkSwitchQuerySchema = z
    .object({
        page: z.number().int().min(1),
        pageSize: z.number().int().min(1).max(1000),
        selectType: z.enum(['all', 'include', 'exclude']).optional(),
        ids: z.array(idSchema).optional(),
    })
    .strict();

/**
 * Switch profiles (v2), batch VLAN networks, network isolation and which switches carry networks (04.3). Every route
 * is verified against docs/openapi (see tests/omadaClient/switchProfiles.test.ts).
 */
export class SwitchProfileOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async send(
        method: Method,
        siteId: string | undefined,
        suffix: string,
        body: unknown,
        customHeaders?: CustomHeaders,
        version?: string,
        params?: Record<string, unknown>
    ): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const url = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`, version);
        const config = { method, url, ...(body === undefined ? {} : { data: body }), ...(params ? { params } : {}) };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    public async listSwitchProfiles(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/lan-profiles', undefined, h, 'v2', pageSchema.parse({ page, pageSize }));
    }
    public async createSwitchProfile(payload: z.input<typeof switchProfilePayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/lan-profiles', switchProfilePayloadSchema.parse(payload), h, 'v2');
    }
    /** Replaces the profile: send every field to keep. */
    public async updateSwitchProfile(
        profileId: string,
        payload: z.input<typeof switchProfilePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PATCH', siteId, `/lan-profiles/${seg(profileId)}`, switchProfilePayloadSchema.parse(payload), h, 'v2');
    }
    public async deleteSwitchProfile(profileId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/lan-profiles/${seg(profileId)}`, undefined, h, 'v2');
    }
    /** Creates one VLAN-only network (and its switch profile) per VLAN, named <name>_<vlan>. */
    public async createVlanNetworks(payload: z.input<typeof createVlansPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/lan-vlans', createVlansPayloadSchema.parse(payload), h);
    }
    public async setNetworkIsolation(networkIds: string[], isolation: boolean, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.batchIsolateInterfaceOpenApiVOSchema.parse({
            ids: z.array(idSchema).min(1).parse(networkIds),
            isolation,
            selectAll: false,
        });
        return await this.send('POST', siteId, '/lan-networks/batch-isolate', body, h, 'v2');
    }
    /** Switches that carry the given networks (6.3 refuses an empty network list with -1001). */
    public async listNetworkSwitches(query: z.input<typeof networkSwitchQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const { networkIds, page, pageSize, searchKey } = networkSwitchQuerySchema.parse(query);
        const body = { currentPage: page, currentPageSize: pageSize, lanNetworkIds: networkIds, ...(searchKey ? { searchKey } : {}) };
        return await this.send('POST', siteId, '/networks/switches', body, h);
    }
    /** Switches whose profile uses the given networks as native network. */
    public async listNativeNetworkSwitches(
        query: z.input<typeof nativeNetworkSwitchQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, '/lan-networks/es-native', nativeNetworkSwitchQuerySchema.parse(query), h);
    }
}

function seg(value: string): string {
    return encodeURIComponent(idSchema.parse(value));
}
