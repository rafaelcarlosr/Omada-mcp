import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');

/** Which reservations a filtered export takes: all, only the given MACs, or all but them. */
export const dhcpExportFilterSchema = z
    .object({
        selectType: z.enum(['all', 'include', 'exclude']),
        macs: z.array(macSchema).optional(),
        netId: idSchema.optional(),
        searchKey: z.string().trim().min(1).optional(),
    })
    .strict()
    .refine((filter) => filter.selectType === 'all' || (filter.macs?.length ?? 0) > 0, 'include and exclude need at least one MAC.');
/** An IP-MAC binding to check against the DHCP reservations before exporting it. */
export const ipMacBindingCheckSchema = z
    .object({ mac: macSchema, ip: z.string().ip({ version: 'v4' }), interfaceId: idSchema, imbId: idSchema.optional() })
    .strict();

/**
 * DHCP reservation files and their link to IP-MAC bindings (04.7, 05): CSV exports, exporting one reservation as an
 * IP-MAC binding and checking a binding against the reservations. The CSV import route answers HTTP 500 on 6.3 and is
 * not implemented. Every route is verified against docs/openapi (see tests/omadaClient/dhcpReservationFiles.test.ts).
 */
export class DhcpReservationFileOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    /** JSON requests; with asText the controller answers with a CSV file, or with an error envelope. */
    private async send(
        method: 'GET' | 'POST',
        siteId: string | undefined,
        suffix: string,
        body: unknown,
        customHeaders?: CustomHeaders,
        version?: string,
        asText = false
    ): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const url = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`, version);
        const config = { method, url, ...(body === undefined ? {} : { data: body }), ...(asText ? { responseType: 'text' as const } : {}) };
        const data = await this.request.request<unknown>(config, true, customHeaders);
        if (asText && typeof data === 'string') {
            const envelope = parseEnvelope(data);
            if (envelope === undefined) return data;
            this.request.ensureSuccess(envelope);
            throw new Error('The controller returned an envelope instead of the exported file.');
        }
        return this.request.ensureSuccess(data as OmadaApiResponse<unknown>);
    }

    /** Every reservation of the site as CSV. */
    public async exportDhcpReservations(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/service/files/dhcp/export', undefined, h, undefined, true);
    }
    /** Chosen reservations as CSV (another column set than the full export: server type and MAC, no binding flag). */
    public async exportSelectedDhcpReservations(
        filter: z.input<typeof dhcpExportFilterSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const { selectType, macs, ...rest } = dhcpExportFilterSchema.parse(filter);
        const body = { selectMacs: { selectType, macs: macs ?? [] }, ...rest };
        return await this.send('POST', siteId, '/setting/service/files/dhcp/batch-export', body, h, undefined, true);
    }
    /** Creates an IP-MAC binding from the reservation of a MAC; 6.3 refuses an IP already bound (-33752). */
    public async exportDhcpReservationToIpMacBinding(mac: string, interfaceId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const suffix = `/setting/service/dhcp/${encodeURIComponent(macSchema.parse(mac))}/export`;
        return await this.send('POST', siteId, suffix, { interfaceId: idSchema.parse(interfaceId) }, h);
    }
    /** Fails (-34515 and similar) when the binding would conflict with a DHCP reservation. */
    public async checkIpMacBindingDhcpReservation(
        binding: z.input<typeof ipMacBindingCheckSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, '/ip-mac-binds/check/dhcp-res', ipMacBindingCheckSchema.parse(binding), h);
    }
}

function parseEnvelope(text: string): OmadaApiResponse<unknown> | undefined {
    if (!text.trimStart().startsWith('{')) return undefined;
    try {
        const value = JSON.parse(text) as unknown;
        return value && typeof value === 'object' && 'errorCode' in value ? (value as OmadaApiResponse<unknown>) : undefined;
    } catch {
        return undefined;
    }
}
