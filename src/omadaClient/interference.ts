import { inflateSync } from 'node:zlib';

import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'DELETE';

const macPathSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');

/** What one interference detection run measures; the controller enables a check only when its flag is true. */
export const interferenceChecksSchema = z
    .object({
        enableInterference: z.boolean().optional().describe('Detect non-Wi-Fi interference.'),
        enableWifiInterference: z.boolean().optional().describe('Detect interference from other Wi-Fi networks.'),
        enableChannelUtil: z.boolean().optional().describe('Measure channel utilization.'),
    })
    .strict();

/**
 * Batch detection limited to the listed APs. The official body also allows selectType "all" and "exclude",
 * which reach APs that were not named; only "include" with explicit MACs is sent.
 */
export const batchInterferenceDetectionSchema = interferenceChecksSchema
    .extend({
        macList: z.array(macPathSchema).min(1).describe('MACs of the APs to scan, from listInterferenceDetectionAps.'),
    })
    .strict();

/**
 * Interference detection (full channel detect) and environment (spectral) scanning on access points.
 *
 * Every route is verified against docs/openapi/15-insight.json (see tests/omadaClient/interference.test.ts).
 */
export class InterferenceOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async sitePath(siteId: string | undefined, suffix: string): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        return this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
    }

    private async send(method: Method, siteId: string | undefined, suffix: string, body: unknown, customHeaders?: CustomHeaders): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix);
        const config = body === undefined ? { method, url } : { method, url, data: body };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    private async list(
        siteId: string | undefined,
        suffix: string,
        customHeaders?: CustomHeaders,
        params: Record<string, unknown> = {}
    ): Promise<unknown[]> {
        return await this.request.fetchPaginated<unknown>(await this.sitePath(siteId, suffix), params, customHeaders);
    }

    /** GET a /files/sites export: the controller answers with the file itself, or with an error envelope. */
    private async download(siteId: string | undefined, suffix: string, customHeaders?: CustomHeaders): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const url = this.buildPath(`/files/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
        const data = await this.request.request<unknown>({ method: 'GET', url, responseType: 'text' }, true, customHeaders);
        if (typeof data === 'string') {
            const envelope = parseEnvelope(data);
            if (envelope === undefined) return data;
            this.request.ensureSuccess(envelope);
            throw new Error('The controller returned an envelope instead of the exported file.');
        }
        this.request.ensureSuccess(data as OmadaApiResponse<unknown>);
        throw new Error('The controller returned an envelope instead of the exported file.');
    }

    // ---- Batch interference detection ----
    public async listInterferenceDetectionAps(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/grid/full-channel-detect/ap-list', h);
    }
    public async getInterferenceDetectionUnsupportedAps(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/full-channel-detect/batch/info', undefined, h);
    }
    public async startBatchInterferenceDetection(
        payload: z.input<typeof batchInterferenceDetectionSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = batchInterferenceDetectionSchema.parse(payload);
        return await this.send('POST', siteId, '/full-channel-detect-start', { selectType: 'include', ...body }, h);
    }
    /** Status of batch runs by history id (6.3 answers an AP MAC with an empty entry). */
    public async getBatchInterferenceDetectionStatus(historyIds: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const idList = z.array(idSchema).min(1).parse(historyIds);
        return await this.send('POST', siteId, '/full-channel-detect/status', { idList }, h);
    }
    public async listInterferenceDetectionHistory(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/full-channel-detect/grid/scan-history', h);
    }
    public async listInterferenceDetectionHistoryAps(historyId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/full-channel-detect/${seg(historyId)}/ap-list`, undefined, h);
    }
    /** Channel utilization one AP measured in a batch run. */
    public async getInterferenceDetectionHistoryChannelLoad(historyId: string, apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/full-channel-detect/${seg(historyId)}/channel-load?mac=${mac(apMac)}`, undefined, h);
    }
    public async listInterferenceDetectionHistoryInterference(historyId: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/full-channel-detect/${seg(historyId)}/grid/interference`, h);
    }
    /** Wi-Fi interference found in a batch run: every AP, or only apMac; optionally one radio (0 2.4 GHz, 1 5 GHz, 3 6 GHz). */
    public async listInterferenceDetectionHistoryWifiInterference(
        historyId: string,
        filter: { apMac?: string; radioId?: number },
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown[]> {
        const params: Record<string, unknown> = { 'filters.type': filter.apMac === undefined ? 0 : 1 };
        if (filter.apMac !== undefined) params['filters.mac'] = macPathSchema.parse(filter.apMac);
        if (filter.radioId !== undefined) params['filters.radioId'] = z.union([z.literal(0), z.literal(1), z.literal(3)]).parse(filter.radioId);
        return await this.list(siteId, `/full-channel-detect/${seg(historyId)}/grid/wifi-interference`, h, params);
    }
    /** The Wi-Fi networks a batch run found, as CSV text. */
    public async exportInterferenceDetectionHistory(historyId: string, siteId?: string, h?: CustomHeaders): Promise<string> {
        return await this.download(siteId, `/full-channel-detect/${seg(historyId)}?format=0`, h);
    }
    public async deleteInterferenceDetectionHistory(historyId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/full-channel-detect/${seg(historyId)}`, undefined, h);
    }

    // ---- Interference detection on one AP ----
    public async startApInterferenceDetection(
        apMac: string,
        payload: z.input<typeof interferenceChecksSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/full-channel-detect-start`, interferenceChecksSchema.parse(payload), h);
    }
    public async getApChannelLoad(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/aps/${mac(apMac)}/full-channel-detect/channel-load`, undefined, h);
    }
    public async listApInterference(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/aps/${mac(apMac)}/full-channel-detect/grid/interference`, h);
    }
    public async listApWifiInterference(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, `/aps/${mac(apMac)}/full-channel-detect/wlan-interference`, h);
    }

    /** The Wi-Fi networks the latest detection on one AP found, as CSV text. */
    public async exportApInterferenceDetection(apMac: string, siteId?: string, h?: CustomHeaders): Promise<string> {
        return await this.download(siteId, `/aps/${mac(apMac)}/full-channel-detect/export?format=0`, h);
    }

    // ---- Environment (spectral) scan ----
    public async startApSpectralScan(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/spectral-scan-start`, undefined, h);
    }
    public async stopApSpectralScan(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, `/aps/${mac(apMac)}/spectral-scan-stop`, undefined, h);
    }
    /** Current scan results since the given sample count; the controller deflates and base64-encodes them. */
    public async getApSpectralScanResult(apMac: string, times: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const count = z.number().int().min(0).parse(times);
        return decodeSpectralResult(
            await this.send('GET', siteId, `/spectral-scan/aps/${mac(apMac)}/spectral-scan-result?times=${count}`, undefined, h)
        );
    }
    public async getApSpectralScanHistory(apMac: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return decodeSpectralResult(await this.send('GET', siteId, `/spectral-scan/aps/${mac(apMac)}/spectral-scan-result/history`, undefined, h));
    }
}

/** Spectral scan results arrive as base64 of deflated JSON; anything else is returned unchanged. */
export function decodeSpectralResult(value: unknown): unknown {
    if (typeof value !== 'string' || value === '') return value;
    let text: string;
    try {
        text = inflateSync(Buffer.from(value, 'base64')).toString('utf8');
    } catch {
        throw new Error('The controller returned a spectral scan result that is not deflated base64.');
    }
    try {
        return JSON.parse(text) as unknown;
    } catch {
        throw new Error('The controller returned a spectral scan result that is not JSON.');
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

function mac(value: string): string {
    return encodeURIComponent(macPathSchema.parse(value));
}

function seg(value: string): string {
    return encodeURIComponent(idSchema.parse(value));
}
