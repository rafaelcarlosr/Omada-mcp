import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

const idSchema = z.string().trim().min(1, 'An identifier is required.');
const vlanSchema = z.number().int().min(1).max(4094);

/** One page of a paged list, with an optional fuzzy search. */
export const lanPageQuerySchema = z
    .object({ page: z.number().int().min(1), pageSize: z.number().int().min(1).max(1000), searchKey: z.string().trim().min(1).optional() })
    .strict();
/** isolationFilter: 0 only networks without isolation, 1 only isolated networks, 2 all. */
export const isolationFilterSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]);

/**
 * Read-only views of LAN networks (04.3): VLAN-purpose networks, which devices, ports and SSIDs carry a network's
 * VLAN, DHCP server devices, capabilities and pools, the network delivery process, switch port profiles per switch,
 * isolation interfaces and the v3 LAN network list. Every route is verified against docs/openapi
 * (see tests/omadaClient/lanNetworkViews.test.ts).
 */
export class LanNetworkViewOperations {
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

    /** Networks whose purpose is VLAN only (no gateway interface). */
    public async listVlanPurposeNetworks(query: z.input<typeof lanPageQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/networks/vlans', undefined, h, undefined, lanPageQuerySchema.parse(query));
    }
    /** MACs (and, for managed ones, name, type and DHCP mode) of the devices that carry the network's VLAN. */
    public async listNetworkVlanDevices(networkId: string, vlan: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send(
            'GET',
            siteId,
            `/networks/${encodeURIComponent(idSchema.parse(networkId))}/vlan/${encodeURIComponent(String(vlanSchema.parse(vlan)))}/devices`,
            undefined,
            h
        );
    }
    /** Per switch: the ports that carry the VLAN (native, tagged, untagged) and the clients seen on them. */
    public async listNetworkVlanPorts(
        networkId: string,
        vlan: number,
        page: number,
        pageSize: number,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send(
            'GET',
            siteId,
            `/networks/${encodeURIComponent(idSchema.parse(networkId))}/vlan/${encodeURIComponent(String(vlanSchema.parse(vlan)))}/ports`,
            undefined,
            h,
            undefined,
            pageParams(page, pageSize)
        );
    }
    public async listNetworkVlanSsids(
        networkId: string,
        vlan: number,
        page: number,
        pageSize: number,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send(
            'GET',
            siteId,
            `/networks/${encodeURIComponent(idSchema.parse(networkId))}/vlan/${encodeURIComponent(String(vlanSchema.parse(vlan)))}/ssids`,
            undefined,
            h,
            undefined,
            pageParams(page, pageSize)
        );
    }
    /** Per device: whether each port can carry the VLAN. */
    public async getNetworkVlanDeviceSupportPorts(networkId: string, vlan: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send(
            'GET',
            siteId,
            `/networks/${encodeURIComponent(idSchema.parse(networkId))}/vlan/${encodeURIComponent(String(vlanSchema.parse(vlan)))}/device-support-ports`,
            undefined,
            h
        );
    }
    /** Devices that can serve DHCP for a network, with their DHCP capabilities. */
    public async listDhcpServerDevices(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/networks/devices', undefined, h, undefined, pageParams(page, pageSize));
    }
    /** Clients that can be chosen in network settings (MAC, name and type). */
    public async listNetworkClients(query: z.input<typeof lanPageQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/networks/client', undefined, h, undefined, lanPageQuerySchema.parse(query));
    }
    public async getNetworkBriefProcess(networkId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/networks/${encodeURIComponent(idSchema.parse(networkId))}/brief-process`, undefined, h);
    }
    public async getNetworkProcess(networkId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/networks/${encodeURIComponent(idSchema.parse(networkId))}/process`, undefined, h);
    }
    public async getNetworkDhcpServerCapabilities(networkId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/networks/${encodeURIComponent(idSchema.parse(networkId))}/dhcp-server/capabilities`, undefined, h);
    }
    public async getNetworkDhcpServerInfo(networkId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/networks/${encodeURIComponent(idSchema.parse(networkId))}/dhcp-server-info`, undefined, h);
    }
    /** Port profiles per switch, as profile name to port list. */
    public async listLanSwitchSettings(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/lan-switch-setting', undefined, h, undefined, pageParams(page, pageSize));
    }
    public async listIsolationInterfaces(
        isolationFilter?: z.input<typeof isolationFilterSchema>,
        searchKey?: string,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const params = {
            ...(isolationFilter === undefined ? {} : { isolation_filter: isolationFilterSchema.parse(isolationFilter) }),
            ...(searchKey ? { searchKey: z.string().trim().min(1).parse(searchKey) } : {}),
        };
        return await this.send('GET', siteId, '/lan-networks/isolate/interfaces', undefined, h, 'v2', params);
    }
    public async listLanNetworksV3(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/lan-networks', undefined, h, 'v3', pageParams(page, pageSize));
    }
}

function pageParams(page: number, pageSize: number): Record<string, number> {
    return lanPageQuerySchema.omit({ searchKey: true }).parse({ page, pageSize });
}
