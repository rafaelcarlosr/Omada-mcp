import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const idSchema = z.string().trim().min(1, 'An identifier is required.');
const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');

/** 0 site CLI (every switch of the site), 1 device CLI (chosen switches), 2 model CLI (one switch model). */
export const cliTypeSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]);
/** A switch bound to a device CLI, with values for the variables its commands use. */
export const cliDeviceSchema = z.object({ deviceMac: macSchema, variableMap: z.record(z.string()).optional() }).strict();

/** A CLI configuration as saved. The controller only accepts switch CLI, so deviceType is added by the client. */
export const cliConfigPayloadSchema = z
    .object({
        name: z.string().trim().min(1).max(64),
        description: z.string().max(256).optional(),
        cliConfig: z.string().min(1, 'cliConfig needs at least one line.'),
        devices: z.array(cliDeviceSchema).optional(),
        model: z.string().trim().min(1).optional(),
        modelVersion: z.string().trim().min(1).optional(),
    })
    .strict();

/** Cross-field rules by CLI type: devices only (and required) for device CLI, model and version only for model CLI. */
export function checkCliPayload(cliType: z.infer<typeof cliTypeSchema>, payload: z.infer<typeof cliConfigPayloadSchema>): void {
    if (cliType === 1 && !payload.devices?.length)
        throw new Error('A device CLI (cliType 1) needs at least one device; 6.3 refuses it otherwise (-1001).');
    if (cliType !== 1 && payload.devices?.length) throw new Error('devices applies only to a device CLI (cliType 1).');
    if (cliType === 2 && (!payload.model || !payload.modelVersion)) throw new Error('A model CLI (cliType 2) needs model and modelVersion.');
    if (cliType !== 2 && (payload.model || payload.modelVersion)) throw new Error('model and modelVersion apply only to a model CLI (cliType 2).');
}

/**
 * Switch CLI configurations (04.2): site, device and model CLI, the switches and models they can target. Applying a
 * configuration pushes commands to switches and is deliberately not exposed. Every route is verified against
 * docs/openapi (see tests/omadaClient/cliConfigs.test.ts).
 */
export class CliConfigOperations {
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

    /** One page of the switch CLI configurations of a type. */
    public async listCliConfigs(cliType: number, page: number, pageSize: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const params = z.object({ page: z.number().int().min(1), pageSize: z.number().int().min(1).max(1000) }).parse({ page, pageSize });
        return await this.send('GET', siteId, `/cli/configs/cli-type/${seg(cliType)}/device-type/switch`, undefined, h, undefined, params);
    }
    public async getCliConfig(cliType: number, configId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send(
            'GET',
            siteId,
            `/cli/config/cli-type/${seg(cliType)}/config-id/${encodeURIComponent(idSchema.parse(configId))}`,
            undefined,
            h
        );
    }
    public async createCliConfig(
        cliType: number,
        payload: z.input<typeof cliConfigPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/cli/config/cli-type/${seg(cliType)}/save`, body(cliType, payload), h);
    }
    /** 6.3 replaces the whole configuration: send every field to keep. */
    public async updateCliConfig(
        cliType: number,
        configId: string,
        payload: z.input<typeof cliConfigPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const suffix = `/cli/config/cli-type/${seg(cliType)}/config-id/${encodeURIComponent(idSchema.parse(configId))}`;
        return await this.send('PATCH', siteId, suffix, body(cliType, payload), h);
    }
    /** One configuration per call: 6.3 deletes only the first ID of a longer list and still answers success. */
    public async deleteCliConfig(cliType: number, configId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/cli/configs/cli-type/${seg(cliType)}`, { configIds: [idSchema.parse(configId)] }, h);
    }
    /** Switches a new CLI configuration can target. */
    public async listCliDevices(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/cli/config/devices/device-type/switch', undefined, h);
    }
    /** Switches whose CLI variables can be imported. */
    public async listCliImportDevices(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/cli/config/devices', undefined, h);
    }
    /** Switch models and versions a model CLI can target. */
    public async listCliModels(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/cli/models/device-type/switch', undefined, h);
    }
}

function seg(cliType: number): string {
    return encodeURIComponent(String(cliTypeSchema.parse(cliType)));
}

function body(cliType: number, payload: z.input<typeof cliConfigPayloadSchema>): Record<string, unknown> {
    const parsed = cliConfigPayloadSchema.parse(payload);
    checkCliPayload(cliTypeSchema.parse(cliType), parsed);
    return { ...parsed, deviceType: 'switch' };
}
