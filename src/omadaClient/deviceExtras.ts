import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const macPathSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');

/** Tag names: 1-128 printable ASCII characters. */
export const deviceTagNameSchema = z
    .string()
    .trim()
    .min(1)
    .max(128)
    .regex(/^[\x20-\x7e]+$/, 'Tag names use printable ASCII characters only.');
/** MACs of the devices to tag and the full tag set they get; an empty tag list is refused by the controller (-1001). */
export const setDeviceTagsPayloadSchema = z
    .object({ macs: z.array(macPathSchema).min(1), tagIds: z.array(idSchema).min(1, 'At least one tag ID is required.') })
    .strict();
/** Per-device remember setting: 0 off, 1 on, 2 follow the site setting. 6.3 also stores other numbers, so they are refused here. */
export const deviceRememberSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]);
/** A time window in epoch seconds. */
export const timelineWindowSchema = z
    .object({ start: z.number().int().nonnegative(), end: z.number().int().nonnegative() })
    .strict()
    .refine((window) => window.start < window.end, 'start must be before end.')
    .refine((window) => window.end < 1e11, 'start and end are epoch seconds, not milliseconds.');
/** Paging and fuzzy search for the bridge-group device lists. */
export const bridgeDeviceQuerySchema = z
    .object({
        page: z.number().int().min(1),
        pageSize: z.number().int().min(1).max(1000),
        searchMacs: z.string().trim().min(1).optional(),
        searchNames: z.string().trim().min(1).optional(),
        searchModels: z.string().trim().min(1).optional(),
        searchSns: z.string().trim().min(1).optional(),
        tagId: idSchema.optional(),
    })
    .strict();
const macListSchema = z.array(macPathSchema).min(1, 'At least one device MAC is required.');

/**
 * Device tags, the online timeline, adoption, upgrade and remember state, uplinks, incident counts, RadSec support,
 * bridge-group devices and the latest-firmware check (03-device). Every route is verified against docs/openapi
 * (see tests/omadaClient/deviceExtras.test.ts).
 */
export class DeviceExtrasOperations {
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

    // ---- Tags ----
    public async createDeviceTag(name: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/devices/tag', { name: deviceTagNameSchema.parse(name) }, h);
    }
    public async renameDeviceTag(tagId: string, name: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PATCH', siteId, '/devices/tag', { tagId: idSchema.parse(tagId), name: deviceTagNameSchema.parse(name) }, h);
    }
    public async deleteDeviceTag(tagId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, '/devices/tag', { tagId: idSchema.parse(tagId) }, h);
    }
    /** Replaces the tag set of each device. */
    public async setDeviceTags(payload: z.input<typeof setDeviceTagsPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/multi-devices/tag', setDeviceTagsPayloadSchema.parse(payload), h);
    }

    // ---- Per-device state ----
    /** Online intervals; 6.3 takes start and end as flat query parameters despite the spec's queryParam object. */
    public async getDeviceTimeline(
        deviceMac: string,
        window: z.input<typeof timelineWindowSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const params = timelineWindowSchema.parse(window);
        return await this.send('GET', siteId, `/devices/${mac(deviceMac)}/timeline`, undefined, h, undefined, params);
    }
    public async checkDeviceMacType(deviceMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/devices/${mac(deviceMac)}/check-mac-type`, undefined, h);
    }
    public async getDeviceAdoptResult(deviceMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/devices/${mac(deviceMac)}/adopt-result`, undefined, h);
    }
    public async getDeviceOnlineUpgradeResult(deviceMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/devices/${mac(deviceMac)}/online-upgrade-result`, undefined, h);
    }
    public async getDeviceRememberConfig(deviceMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/devices/${mac(deviceMac)}/remember`, undefined, h);
    }
    public async setDeviceRememberConfig(
        deviceMac: string,
        remember: z.input<typeof deviceRememberSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/devices/${mac(deviceMac)}/remember`, { remember: deviceRememberSchema.parse(remember) }, h);
    }

    // ---- Site-wide reads ----
    /** Uplink device, port, speed and duplex of each device (a read, although the route is a POST). */
    public async getDeviceUplinkInfo(deviceMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/devices/uplink-info', { deviceMacs: macListSchema.parse(deviceMacs) }, h);
    }
    /** Incident counts of chosen devices in one site (a read, although the route is a POST). */
    public async getSiteDeviceIncidentCounts(deviceMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/devices/incidents', { deviceList: macListSchema.parse(deviceMacs) }, h);
    }
    /** Whether the site has devices that cannot run RadSec. */
    public async checkRadsecUnsupportedDevices(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/devices/un-support-radsec', undefined, h);
    }
    public async listBridgeGroupedDevices(query: z.input<typeof bridgeDeviceQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/grid/bridge-devices/adopted', undefined, h, undefined, bridgeParams(query));
    }
    public async listBridgeUngroupedDevices(query: z.input<typeof bridgeDeviceQuerySchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/grid/bridge-devices/pending', undefined, h, undefined, bridgeParams(query));
    }

    // ---- Latest-firmware check ----
    /** Asks the cloud for the latest firmware of every device in the site; returns a taskId. Nothing is upgraded. */
    public async startFirmwareCheck(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/all-devices/start-check-latest-firmware', undefined, h);
    }
    public async getFirmwareCheckTask(taskId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/all-devices/check-latest-firmware-tasks/${encodeURIComponent(idSchema.parse(taskId))}`, undefined, h);
    }
}

function mac(value: string): string {
    return encodeURIComponent(macPathSchema.parse(value));
}

function bridgeParams(query: z.input<typeof bridgeDeviceQuerySchema>): Record<string, unknown> {
    const { tagId, ...rest } = bridgeDeviceQuerySchema.parse(query);
    return { ...rest, ...(tagId ? { 'filters.tag': tagId } : {}) };
}
