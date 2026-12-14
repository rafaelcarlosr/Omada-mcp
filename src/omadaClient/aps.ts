import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';
import type { Input } from './siteConfig.js';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH';

const macPathSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const macListSchema = z.array(macPathSchema).min(1, 'At least one AP MAC is required.');

/** Request bodies of the AP routes; batch routes also check their MAC lists (macListSchema) before sending. */
export const apVlanPayloadSchema = schemas.updateApVlanOpenApiVO03Schema;
export const apsVlanPayloadSchema = schemas.batchUpdateApVlanOpenApiVO03Schema;
export const apLagPayloadSchema = schemas.updateApTrunkSettingOpenApiVO03Schema;
export const apsLagPayloadSchema = schemas.batchUpdateApLagOpenApiVO03Schema;
export const apAntennaPayloadSchema = schemas.updateApAntSwitchConfig03Schema;
export const apManagementWlanPayloadSchema = schemas.apManagementSsidConfig03Schema;
export const apUplinkPayloadSchema = schemas.apUplinkConfigOpenApiVO03Schema;
export const apsPortConfigPayloadSchema = schemas.batchUpdateMultiApPortsOpenApiVO03Schema;
export const apMoveSitePayloadSchema = schemas.apMoveSiteOpenApiVO03Schema;

/** Parse a batch body and check its AP MAC list, which the generated schema leaves as plain strings. */
function withMacs<T extends object>(schema: { parse: (value: unknown) => T }, payload: unknown, key: string): T {
    const list = (payload as Record<string, unknown> | undefined)?.[key];
    macListSchema.parse(list);
    return schema.parse(payload);
}

/**
 * Access-point reads and actions not covered by DeviceOperations: AFC, LAN traffic, interference
 * detection status, L3 access, LAG, management WLAN, SSID overrides, VLAN, RF scan, port VLANs,
 * antenna, uplink, bridge (P2P) pairing and roles, mesh speed test and parents, GPS location,
 * channel info and moving APs between sites.
 *
 * Every route is verified against docs/openapi (see tests/omadaClient/aps.test.ts).
 */
export class ApOperations {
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
        version?: string
    ): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix, version);
        const config = body === undefined ? { method, url } : { method, url, data: body };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    private async list(siteId: string | undefined, suffix: string, customHeaders?: CustomHeaders, version?: string): Promise<unknown[]> {
        return await this.request.fetchPaginated<unknown>(await this.sitePath(siteId, suffix, version), {}, customHeaders);
    }

    public async getApAfcStatus(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/afc`, undefined, h, 'v1');
    }
    public async getApLanTraffic(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/lan-traffic-info`, undefined, h, 'v1');
    }
    public async getApInterferenceDetectionStatus(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/full-channel-detect/status`, undefined, h, 'v1');
    }
    public async getApL3Access(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/l3access`, undefined, h, 'v1');
    }
    public async getApLagConfig(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/lag`, undefined, h, 'v1');
    }
    public async getApManagementWlan(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/management-wlan`, undefined, h, 'v1');
    }
    public async listApPortVlans(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/aps/${mac(apMac)}/port-vlans`, h, 'v1');
    }
    public async getApSsidOverrides(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/override`, undefined, h, 'v2');
    }
    public async setApSsidOverrides(
        apMac: string,
        payload: Input<typeof schemas.apSsidOverrideOpenApiV2VO03Schema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PATCH', siteId, `/aps/${mac(apMac)}/override`, schemas.apSsidOverrideOpenApiV2VO03Schema.parse(payload), h, 'v2');
    }
    public async getApRfScanResult(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/rf-scan-result`, undefined, h, 'v2');
    }
    public async startApRfScan(
        apMac: string,
        payload: Input<typeof schemas.rFScanCommand03Schema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/start-rf-scan`, schemas.rFScanCommand03Schema.parse(payload), h, 'v2');
    }
    public async listLockToApAps(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/lockToAp/aps', undefined, h, 'v2');
    }

    // ---- VLAN, LAG, antenna, management WLAN, uplink and LAN ports ----
    public async getApVlanSettings(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/vlan`, undefined, h, 'v2');
    }
    public async setApVlanSettings(apMac: string, payload: Input<typeof apVlanPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, `/aps/${mac(apMac)}/vlan`, apVlanPayloadSchema.parse(payload), h, 'v2');
    }
    public async setApsVlanSettings(payload: Input<typeof apsVlanPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/aps/vlan', withMacs(apsVlanPayloadSchema, payload, 'apMacList'), h, 'v2');
    }
    public async setApLagConfig(apMac: string, payload: Input<typeof apLagPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, `/aps/${mac(apMac)}/lag`, apLagPayloadSchema.parse(payload), h, 'v1');
    }
    public async setApsLagConfig(payload: Input<typeof apsLagPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/aps/lag', withMacs(apsLagPayloadSchema, payload, 'apMacList'), h, 'v1');
    }
    public async getApAntennaSetting(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/ant-switch`, undefined, h, 'v1');
    }
    public async setApAntennaSetting(
        apMac: string,
        payload: Input<typeof apAntennaPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PUT', siteId, `/aps/${mac(apMac)}/ant-switch`, apAntennaPayloadSchema.parse(payload), h, 'v1');
    }
    public async setApManagementWlan(
        apMac: string,
        payload: Input<typeof apManagementWlanPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PUT', siteId, `/aps/${mac(apMac)}/management-wlan`, apManagementWlanPayloadSchema.parse(payload), h, 'v1');
    }
    public async setApUplinkConfig(
        apMac: string,
        payload: Input<typeof apUplinkPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PUT', siteId, `/aps/${mac(apMac)}/uplink-config`, apUplinkPayloadSchema.parse(payload), h, 'v1');
    }
    /** Configure LAN ports of several wall-plate APs at once; APs without a downlink port are refused (-39759). */
    public async setApsPortConfig(payload: Input<typeof apsPortConfigPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/aps/ports/config', withMacs(apsPortConfigPayloadSchema, payload, 'apMacList'), h, 'v1');
    }

    // ---- Bridge (P2P), mesh, GPS, channels and site moves ----
    public async getApBridgeInfo(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/p2pInfo`, undefined, h, 'v1');
    }
    public async getApPairingWindowResult(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/paring-window-result`, undefined, h, 'v1');
    }
    public async startApPairingWindow(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/start-paring-window`, undefined, h, 'v1');
    }
    public async stopApPairingWindow(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/stop-paring-window`, undefined, h, 'v1');
    }
    public async changeApBridgeRole(mainMac: string, clientMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.changeP2pRole03Schema.parse({ mainMac: macPathSchema.parse(mainMac), clientMac: macPathSchema.parse(clientMac) });
        return await this.send('POST', siteId, '/aps/change-role', body, h, 'v1');
    }
    /** Speed test between a main AP and its mesh/bridge client (childMac). */
    public async startApSpeedTest(apMac: string, childMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.speedTestCommand03Schema.parse({ childMac: macPathSchema.parse(childMac) });
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/start-speed-test`, body, h, 'v1');
    }
    public async listApMeshCandidateParents(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/aps/${mac(apMac)}/grid/mesh/candiParents`, h, 'v1');
    }
    public async updateApGpsLocation(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/location-gps`, undefined, h, 'v1');
    }
    /** Channels each radio of the listed APs may use, with power and width limits. */
    public async getApsChannelInfo(apMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/aps/channel-info', { macList: macListSchema.parse(apMacs) }, h, 'v1');
    }
    public async moveApsToSite(payload: Input<typeof apMoveSitePayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/aps/site-move', withMacs(apMoveSitePayloadSchema, payload, 'apMacs'), h, 'v1');
    }
}

function mac(value: string): string {
    return encodeURIComponent(macPathSchema.parse(value));
}
