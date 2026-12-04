import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST';

const macPathSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
/** Device types the v2 statistics routes accept. */
export const statDeviceTypeSchema = z.enum(['ap', 'gateway', 'switch', 'olt']);

/** A statistics window in epoch seconds with the attributes to return (others come back as 0 or are omitted). */
export const deviceStatQuerySchema = z
    .object({
        start: z.number().int().nonnegative(),
        end: z.number().int().nonnegative(),
        attrs: z.array(z.string().trim().min(1)).min(1),
        ports: z.array(z.number().int().min(1)).optional(),
    })
    .strict()
    .refine((query) => query.start < query.end, 'start must be before end.')
    .refine((query) => query.end < 1e11, 'start and end are epoch seconds, not milliseconds.');

/**
 * Device statistics (13-monitor): v2 per-device statistics at 5-minute, hourly and daily granularity, and the
 * switch statistics view and port chart. Every route is verified against docs/openapi (see tests/omadaClient/deviceStats.test.ts).
 */
export class DeviceStatsOperations {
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

    public async getDeviceStats5Min(
        deviceMac: string,
        deviceType: z.input<typeof statDeviceTypeSchema>,
        query: z.input<typeof deviceStatQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const [body, params] = statArgs(deviceType, query);
        return await this.send('POST', siteId, `/stat/${mac(deviceMac)}/5min`, body, h, 'v2', params);
    }
    public async getDeviceStatsHourly(
        deviceMac: string,
        deviceType: z.input<typeof statDeviceTypeSchema>,
        query: z.input<typeof deviceStatQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const [body, params] = statArgs(deviceType, query);
        return await this.send('POST', siteId, `/stat/${mac(deviceMac)}/hourly`, body, h, 'v2', params);
    }
    public async getDeviceStatsDaily(
        deviceMac: string,
        deviceType: z.input<typeof statDeviceTypeSchema>,
        query: z.input<typeof deviceStatQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const [body, params] = statArgs(deviceType, query);
        return await this.send('POST', siteId, `/stat/${mac(deviceMac)}/daily`, body, h, 'v2', params);
    }
    /** Port status, link and traffic counters, uplink and capabilities of one switch. */
    public async getSwitchStatistics(switchMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/stat/switches/${mac(switchMac)}`, undefined, h);
    }
    /** CPU, memory and per-port traffic samples of one switch (a read, although the route is a POST). */
    public async getSwitchStatisticsChart(
        switchMac: string,
        query: z.input<typeof deviceStatQuerySchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/stat/switches/${mac(switchMac)}/chart`, deviceStatQuerySchema.parse(query), h);
    }
}

function statArgs(deviceType: string, query: z.input<typeof deviceStatQuerySchema>): [unknown, Record<string, unknown>] {
    return [deviceStatQuerySchema.parse(query), { type: statDeviceTypeSchema.parse(deviceType) }];
}

function mac(value: string): string {
    return encodeURIComponent(macPathSchema.parse(value));
}
