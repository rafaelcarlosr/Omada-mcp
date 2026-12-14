import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type In<S extends z.ZodTypeAny> = z.input<S>;

const idSchema = z.string().trim().min(1, 'An identifier is required.');

/**
 * SSID configuration sections patched by SSID ID, with their official request schemas. Rate control uses the
 * WLAN-scoped route because controller 6.3 answers HTTP 500 on the by-site rate-control route for any body.
 */
export const SSID_SECTIONS = {
    'band-steer': schemas.updateSsidBandSteerOpenApiVOSchema,
    'dhcp-option': schemas.updateSsidDhcpOptionOpenApiVOSchema,
    enable: schemas.updateSsidEnableStatusOpenApiVOSchema,
    hotspotv2: schemas.updateSsidHotspotV2SettingOpenApiVOSchema,
    'load-balance': schemas.updateSsidLoadBalanceOpenApiVOSchema,
    'mac-filter': schemas.updateSsidMacFilterOpenApiVOSchema,
    'multicast-config': schemas.updateSsidMultiCastOpenApiVOSchema,
    'rate-control': schemas.updateSsidRateControlOpenApiVOSchema,
    'rate-limit': schemas.updateSsidRateLimitOpenApiVOSchema,
    'wifi-calling': schemas.updateWifiCallingOpenApiVOSchema,
    'wlan-schedule': schemas.updateSsidWlanScheduleOpenApiVOSchema,
} as const;
export type SsidSection = keyof typeof SSID_SECTIONS;
export const ssidSectionSchema = z.enum(Object.keys(SSID_SECTIONS) as [SsidSection, ...SsidSection[]]);
type ByIdSection = Exclude<SsidSection, 'rate-control'>;

const pageQuerySchema = z.object({ page: z.number().int().min(1), pageSize: z.number().int().min(1).max(1000) }).strict();
export const wlanGroupQuerySchema = pageQuerySchema.extend({ searchKey: z.string().trim().min(1).optional() }).strict();

/**
 * A v2 SSID. 6.3 refuses it without chooseDevices (-1001): 0 puts it on every AP group, 1 only on apGroupIds.
 * The official schema's security rules (VLAN ID, PSK key) are checked as well.
 */
export const siteSsidPayloadSchema = schemas.createSsidOpenApiVOSchema.superRefine((payload, ctx) => {
    const issue = (path: string, message: string): void => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    if (payload.chooseDevices === undefined) issue('chooseDevices', 'chooseDevices is required: 0 every AP group, 1 the AP groups in apGroupIds.');
    if (payload.chooseDevices === 1 && !payload.apGroupIds?.length) issue('apGroupIds', 'chooseDevices 1 needs at least one AP group ID.');
    if (payload.chooseDevices === 0 && payload.apGroupIds?.length) issue('apGroupIds', 'apGroupIds applies only to chooseDevices 1.');
    if (payload.vlanEnable && payload.vlanId === undefined && payload.vlanSetting === undefined)
        issue('vlanId', 'vlanId or vlanSetting is required when vlanEnable is true.');
    if (payload.security === 3 && !payload.pskSetting?.securityKey) issue('pskSetting', 'WPA-Personal (security 3) requires pskSetting.securityKey.');
    if (payload.security === 2 && !payload.entSetting) issue('entSetting', 'WPA-Enterprise (security 2) requires entSetting.');
    if ((payload.security === 4 || payload.security === 5) && !payload.ppskSetting)
        issue('ppskSetting', 'PPSK (security 4 or 5) requires ppskSetting.');
});

/**
 * SSIDs by ID (detail, section settings, AP group binding) and AP groups. These need no adopted AP.
 *
 * Every route is verified against docs/openapi (see tests/omadaClient/wireless.test.ts).
 */
export class WirelessOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async sitePath(siteId: string | undefined, suffix: string, version?: string): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        return this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`, version);
    }

    private async send(
        method: Method,
        siteId: string | undefined,
        suffix: string,
        body: unknown,
        customHeaders?: CustomHeaders,
        version?: string,
        params?: Record<string, unknown>
    ): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix, version);
        const config = { method, url, ...(body === undefined ? {} : { data: body }), ...(params ? { params } : {}) };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    /** All pages; the 6.3 AP group routes accept at most 100 rows per page. */
    private async list(siteId: string | undefined, suffix: string, customHeaders?: CustomHeaders, version?: string): Promise<unknown[]> {
        return await this.request.fetchPaginated<unknown>(await this.sitePath(siteId, suffix, version), {}, customHeaders, 100);
    }

    // ---- SSIDs by ID ----
    public async getSsidConfig(ssidId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/wireless-network/ssids/${seg(ssidId)}`, undefined, h);
    }
    public async listDuplicateSsidNames(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/wireless-network/ssids/duplicate-name', undefined, h);
    }
    public async listSsidApGroups(ssidId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/wireless-network/ssids/${seg(ssidId)}/ap-groups`, undefined, h);
    }
    public async setSsidApGroups(ssidId: string, apGroupIds: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.updateSsidBindApGroupOpenApiVOSchema.parse({ apGroupIds });
        return await this.send('PATCH', siteId, `/wireless-network/ssids/${seg(ssidId)}/ap-groups`, body, h);
    }
    public async setSsidSection(
        ssidId: string,
        section: ByIdSection,
        payload: In<(typeof SSID_SECTIONS)[ByIdSection]>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        if (!(section in SSID_SECTIONS) || section === ('rate-control' as SsidSection)) {
            throw new Error(`Unsupported SSID section "${String(section)}".`);
        }
        const body = SSID_SECTIONS[section].parse(payload);
        return await this.send('PATCH', siteId, `/wireless-network/ssids/${seg(ssidId)}/${section}`, body, h);
    }
    public async setSsidRateControl(
        wlanId: string,
        ssidId: string,
        payload: In<typeof schemas.updateSsidRateControlOpenApiVOSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = schemas.updateSsidRateControlOpenApiVOSchema.parse(payload);
        return await this.send('PATCH', siteId, `/wireless-network/wlans/${seg(wlanId)}/ssids/${seg(ssidId)}/update-rate-control`, body, h);
    }

    // ---- SSIDs by site (v2 list and create, delete and basic config by ID) ----
    /** Every SSID of the site, all pages (v2). */
    public async listSiteSsids(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/wireless-network/ssids', h, 'v2');
    }
    /** One page of the site's SSIDs (v2). */
    public async listSiteSsidsPage(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/wireless-network/ssids', undefined, h, 'v2', pageQuerySchema.parse({ page, pageSize }));
    }
    /** Creates an SSID for the whole site (chooseDevices 0) or for chosen AP groups (chooseDevices 1); returns its id. */
    public async createSiteSsid(payload: In<typeof siteSsidPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/wireless-network/ssids', siteSsidPayloadSchema.parse(payload), h, 'v2');
    }
    public async deleteSiteSsid(ssidId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/wireless-network/ssids/${seg(ssidId)}`, undefined, h);
    }
    /** Replaces the basic config (name, band, security, VLAN...) of an SSID; security settings must be sent again. */
    public async updateSiteSsidBasicConfig(
        ssidId: string,
        payload: In<typeof schemas.updateSsidBasicConfigOpenApiVOSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = schemas.updateSsidBasicConfigOpenApiVOSchema.parse(payload);
        return await this.send('PATCH', siteId, `/wireless-network/ssids/${seg(ssidId)}/basic-config`, body, h);
    }

    // ---- WLAN groups (v2) ----
    /** One page of WLAN groups with the site's per-band SSID limits (maxSsids2G...). */
    public async listWlanGroupsPage(query: In<typeof wlanGroupQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/wireless-network/wlans', undefined, h, 'v2', wlanGroupQuerySchema.parse(query));
    }
    public async getWlanGroup(wlanId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/wireless-network/wlans/${seg(wlanId)}`, undefined, h, 'v2');
    }

    // ---- AP groups ----
    public async listApGroups(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/ap-groups', h);
    }
    public async getApGroup(apGroupId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/ap-groups/${seg(apGroupId)}/info`, undefined, h);
    }
    public async listApGroupAps(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/ap-groups/aps', h);
    }
    public async getApGroupCount(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/count-ap-groups', undefined, h);
    }
    public async createApGroup(payload: In<typeof schemas.createApGroupOpenApiVOSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/ap-groups', schemas.createApGroupOpenApiVOSchema.parse(payload), h);
    }
    public async updateApGroup(
        apGroupId: string,
        payload: In<typeof schemas.updateApGroupOpenApiVOSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PATCH', siteId, `/ap-groups/${seg(apGroupId)}`, schemas.updateApGroupOpenApiVOSchema.parse(payload), h);
    }
    public async deleteApGroup(apGroupId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/ap-groups/${seg(apGroupId)}`, undefined, h);
    }
}

function seg(value: string): string {
    return encodeURIComponent(idSchema.parse(value));
}
