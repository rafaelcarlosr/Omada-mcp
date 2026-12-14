import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

/**
 * What a WAN port list is for: 0 ACL, 1 QoS, 2 IP-MAC binding, 3 IGMP proxy, 4 virtual WAN, 5 port forwarding,
 * 6 one-to-one NAT, 7 bandwidth control, 8 static routing, 9 policy routing, 10 VPN, 11 SSL VPN, 12 DDNS, 13 UPnP,
 * 14 MLD, 15 LAN.
 */
export const wanPortFunctionSchema = z.number().int().min(0).max(15);
export const iotTransmitPowerQuerySchema = z
    .object({ page: z.number().int().min(1), pageSize: z.number().int().min(1).max(1000), searchKey: z.string().trim().min(1).optional() })
    .strict();

/**
 * Read-only site state (04.2, 04.3, 04.8, 05): the experience index, which settings the site uses, switch support,
 * 6 GHz APs, PoE ports, remote VPN sites, virtual WANs, Japan disaster mode, available WAN ports and IoT transmit
 * power. Every route is verified against docs/openapi (see tests/omadaClient/siteStatus.test.ts).
 */
export class SiteStatusOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async send(
        method: 'GET',
        siteId: string | undefined,
        suffix: string,
        _body: undefined,
        customHeaders?: CustomHeaders,
        version?: string,
        params?: Record<string, unknown>
    ): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const url = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`, version);
        const config = { method, url, ...(params ? { params } : {}) };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    /** Last wireless experience scan results. */
    public async getExperienceIndex(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/experienceIndex', undefined, h);
    }
    /** Which features the site has configured (virtual WAN, VPNs, QoS, IP-MAC binding...), as booleans. */
    public async getSiteSettingUsage(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/exist', undefined, h);
    }
    /** Whether the site has L2 switches and enterprise (ES) switches. */
    public async getSwitchSupport(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/switch-support', undefined, h);
    }
    public async getSite6gApExists(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/wireless-network/multi-band-6g/exist', undefined, h);
    }
    /** PoE-capable devices of the site with their PoE port IDs. */
    public async listPoePorts(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/poe-ports', undefined, h);
    }
    /** Remote sites a site-to-site VPN can reach. */
    public async listRemoteSites(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/remoteSites', undefined, h);
    }
    public async listAvailableVirtualWans(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/available-virtual-wans', undefined, h);
    }
    /** Japan disaster mode status. */
    public async getDisasterMode(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/disaster', undefined, h);
    }
    /** WAN ports a feature can use, and whether the WAN settings override is on. */
    public async getAvailableWanPorts(wanFunction: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/wan-ports', undefined, h, undefined, { function: wanPortFunctionSchema.parse(wanFunction) });
    }
    /** IoT-capable devices with their broadcast transmit power. */
    public async listIotTransmitPower(query: z.input<typeof iotTransmitPowerQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/setting/iot/radio/transmit-power', undefined, h, undefined, iotTransmitPowerQuerySchema.parse(query));
    }
}
