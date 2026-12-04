import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'DELETE';

const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const macListSchema = z.array(macSchema).min(1, 'At least one MAC is required.');
const pageSchema = z.object({ page: z.number().int().min(1), pageSize: z.number().int().min(1).max(1000) }).strict();
/** A monitored device: the controller needs its MAC and device type (from the eligible device list). */
export const monitorDeviceSchema = z.object({ mac: macSchema, deviceType: z.number().int() }).strict();

/**
 * Intelli Recover monitoring (18-intelli-recover): the devices and clients the controller watches and power-cycles
 * through their PoE uplink when they stop answering, and the ones eligible for it. The PoE reboot commands are
 * deliberately not exposed. Every route is verified against docs/openapi (see tests/omadaClient/intelliRecover.test.ts).
 */
export class IntelliRecoverOperations {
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

    public async listMonitoredDevices(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/monitor-device/grids', undefined, h, undefined, pageSchema.parse({ page, pageSize }));
    }
    /** Devices that can be monitored: their PoE uplink, and eligibleFlag. */
    public async listEligibleMonitorDevices(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/monitor-device/eligible-device-grids', undefined, h, undefined, pageSchema.parse({ page, pageSize }));
    }
    public async listMonitoredClients(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/monitor-client/grids', undefined, h, undefined, pageSchema.parse({ page, pageSize }));
    }
    public async listEligibleMonitorClients(page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/monitor-client/eligible-client-grids', undefined, h, undefined, pageSchema.parse({ page, pageSize }));
    }
    /** Whether a device can be monitored (verifyResult, reason, eligibleFlag). */
    public async verifyMonitorDevice(device: z.input<typeof monitorDeviceSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/monitor-device/verify', { monitorDevice: monitorDeviceSchema.parse(device) }, h);
    }
    public async verifyMonitorClient(clientMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/monitor-client/verify', { monitorClient: { mac: macSchema.parse(clientMac) } }, h);
    }
    /** 6.3 answers success for an ineligible device and adds nothing: check eligibility first and read back. */
    public async addMonitorDevices(devices: z.input<typeof monitorDeviceSchema>[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/monitor-device/add', { addDeviceList: z.array(monitorDeviceSchema).min(1).parse(devices) }, h);
    }
    public async addMonitorClients(clientMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/monitor-client/add', { addClientList: macListSchema.parse(clientMacs).map((mac) => ({ mac })) }, h);
    }
    public async deleteMonitorDevices(deviceMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, '/monitor-device/delete', { deleteMacs: macListSchema.parse(deviceMacs) }, h);
    }
    public async deleteMonitorClients(clientMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, '/monitor-client/delete', { deleteMacs: macListSchema.parse(clientMacs) }, h);
    }
}
