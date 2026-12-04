import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';

const idSchema = z.string().trim().min(1, 'An identifier is required.');
const DSCP = ['any', '8', '16', '24', '32', '40', '48', '56', '10', '12', '14', '18', '20', '22', '26', '28', '30', '34', '36', '38', '46'];

/** A gateway QoS class rule: classType 1-3 (class 1-3), ipVersion 0 IPv4 or 1 IPv6, dscp "any" or a DSCP value. */
export const classRulePayloadSchema = schemas.classRuleOpenApiVOSchema.extend({
    ipVersion: z.union([z.literal(0), z.literal(1)]),
    classType: z.number().int().min(1).max(3),
    dscp: z.string().refine((value) => DSCP.includes(value), `dscp must be one of ${DSCP.join(', ')}.`),
    localIp: idSchema,
    remoteIp: idSchema,
    serviceType: idSchema,
});
/** Outbound DSCP tagging per class: 0 others, 1-3 class 1-3, each class once. 6.3 refuses an empty list (-1001). */
export const tagOutboundPayloadSchema = schemas.tagOutConfigOpenApiVOSchema.superRefine((value, ctx) => {
    if (!value.tagConfigList.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tagConfigList'], message: '6.3 refuses an empty list.' });
    const classes = value.tagConfigList.map((item) => item.classType);
    if (classes.some((item) => item < 0 || item > 3))
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tagConfigList'], message: 'classType is 0-3.' });
    if (new Set(classes).size !== classes.length)
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tagConfigList'], message: 'Each class appears once.' });
    if (value.tagConfigList.some((item) => item.dscp === 'any' || !DSCP.includes(item.dscp))) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['tagConfigList'], message: `dscp must be one of ${DSCP.slice(1).join(', ')}.` });
    }
});
/**
 * IoT registry aging time. The spec names the fields agingTime_iotAgingTime and format_iotAgingTime, but 6.3 reads
 * agingTime and format (-1001 "must not be null" otherwise). format 0 seconds (30-86400), 1 minutes (1-1440), 2 hours (1-24).
 */
export const iotAgingTimeSchema = z
    .object({ agingTime: z.number().int(), format: z.union([z.literal(0), z.literal(1), z.literal(2)]) })
    .strict()
    .superRefine((value, ctx) => {
        const [min, max] = (
            [
                [30, 86400],
                [1, 1440],
                [1, 24],
            ] as const
        )[value.format];
        if (value.agingTime < min || value.agingTime > max) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['agingTime'],
                message: `agingTime must be ${min}-${max} for format ${value.format}.`,
            });
        }
    });

/**
 * Gateway QoS class rules and outbound tagging (04.7), IoT aging time (05), and small site reads: WLAN group count
 * (04.3) and every certificate profile (04.4). Every route is verified against docs/openapi (see
 * tests/omadaClient/siteExtras.test.ts).
 */
export class SiteExtraOperations {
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

    /** Returns the new rule ID. */
    public async createGatewayQosClassRule(payload: z.input<typeof classRulePayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/qos/gateway/class-rules', classRulePayloadSchema.parse(payload), h);
    }
    public async updateGatewayQosClassRule(
        ruleId: string,
        payload: z.input<typeof classRulePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PUT', siteId, `/qos/gateway/class-rules/${seg(ruleId)}`, classRulePayloadSchema.parse(payload), h);
    }
    public async deleteGatewayQosClassRule(ruleId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/qos/gateway/class-rules/${seg(ruleId)}`, undefined, h);
    }
    public async updateTagOutboundTraffic(payload: z.input<typeof tagOutboundPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/qos/gateway/tag-outbound-traffic', tagOutboundPayloadSchema.parse(payload), h);
    }
    public async getIotAgingTime(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/iot/aging-time', undefined, h);
    }
    public async setIotAgingTime(payload: z.input<typeof iotAgingTimeSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/setting/iot/aging-time', iotAgingTimeSchema.parse(payload), h);
    }
    /** WLAN group count and whether the site exceeds its limit. */
    public async countWlanGroups(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/wireless-network/cmd/countWlans', undefined, h);
    }
    /** Every certificate profile of the site, unpaged. */
    public async listAllCertProfiles(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/profiles/all-cert-profiles', undefined, h);
    }
}

function seg(value: string): string {
    return encodeURIComponent(idSchema.parse(value));
}
