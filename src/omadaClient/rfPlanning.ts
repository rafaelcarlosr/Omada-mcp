import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import { isZip, readZipEntries } from '../utils/zip.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type In<S extends z.ZodTypeAny> = z.input<S>;

const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');
const msSchema = z.number().int().min(0, 'Timestamps are epoch milliseconds.');
const CURRENT_PAGE = ['currentPage', 'currentPageSize'] as const;
/** The RRM dashboard refuses a window longer than one day (-1001). */
export const DASHBOARD_MAX_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Automatic (adaptive) WLAN optimization setting without the read-only resource field. */
export const rrmSettingPayloadSchema = schemas.rrmSettingOpenApiVOSchema.omit({ resource: true }).extend({
    mode: z.union([z.literal(0), z.literal(1)]).describe('0 disables automatic WLAN optimization, 1 runs it adaptively.'),
    timeRangeAction: z
        .union([z.literal(0), z.literal(1)])
        .optional()
        .describe('With timeRangeEnable: 0 optimizes outside the time range, 1 inside it.'),
});

/** WLAN optimization (RF planning) deploy configuration: automatic, or custom with the parts to deploy. */
export const rfPlanningConfigPayloadSchema = schemas.rFPlanningDeployConfigSchema
    .extend({ mode: z.union([z.literal(0), z.literal(1)]).describe('0 automatic configuration, 1 custom configuration (customSetting).') })
    .superRefine((value, ctx) => {
        if (value.mode === 1 && value.customSetting === undefined) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['customSetting'], message: 'Custom configuration (mode 1) needs customSetting.' });
        }
    });

/** WLAN optimization schedule; weekly needs dayOfWeek and monthly needs dayOfMonth. */
export const rfPlanningSchedulePayloadSchema = schemas.rFPlanningScheduleConfigOpenApiVOSchema.superRefine((value, ctx) => {
    const { timingType, dayOfWeek, dayOfMonth } = value.occurrence;
    if (![1, 2, 3].includes(timingType)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['occurrence', 'timingType'], message: 'timingType is 1 daily, 2 weekly or 3 monthly.' });
    }
    if (timingType === 2 && (dayOfWeek === undefined || dayOfWeek < 0 || dayOfWeek > 6)) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['occurrence', 'dayOfWeek'],
            message: 'A weekly schedule needs dayOfWeek 0 (Sunday) to 6.',
        });
    }
    if (timingType === 3 && (dayOfMonth === undefined || dayOfMonth < 1 || dayOfMonth > 31)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['occurrence', 'dayOfMonth'], message: 'A monthly schedule needs dayOfMonth 1 to 31.' });
    }
});

export const optimizationStrategySchema = z
    .union([z.literal(0), z.literal(1)])
    .describe('0 global optimization; 1 adjusts the last plan (the same as 0 before the first run).');

/** The exported CSV files of a WLAN optimization history export. */
export interface RfPlanningExportFile {
    name: string;
    csv: string;
}

/**
 * WLAN optimization (RF planning), automatic RRM and the site-wide radio settings that go with them
 * (roaming, mesh, band steering, beacon control). The reads of the planning config/result and of the
 * site radio settings live in NetworkOperations.
 *
 * Every route is verified against docs/openapi (see tests/omadaClient/rfPlanning.test.ts).
 */
export class RfPlanningOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async sitePath(siteId: string | undefined, suffix: string): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        return this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
    }

    private async send(
        method: Method,
        siteId: string | undefined,
        suffix: string,
        body: unknown,
        customHeaders?: CustomHeaders,
        params?: Record<string, unknown>
    ): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix);
        const config = { method, url, ...(body === undefined ? {} : { data: body }), ...(params === undefined ? {} : { params }) };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    private async list(
        siteId: string | undefined,
        suffix: string,
        customHeaders?: CustomHeaders,
        params: Record<string, unknown> = {},
        pageParams?: readonly [string, string]
    ): Promise<unknown[]> {
        const url = await this.sitePath(siteId, suffix);
        return pageParams === undefined
            ? await this.request.fetchPaginated<unknown>(url, params, customHeaders)
            : await this.request.fetchPaginated<unknown>(url, params, customHeaders, 200, pageParams);
    }

    /** POST to a /files/sites export route; the controller answers with the file, or with an error envelope. */
    private async exportFile(siteId: string | undefined, suffix: string, body: unknown, customHeaders?: CustomHeaders): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const url = this.buildPath(`/files/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
        return await this.request.request<unknown>({ method: 'POST', url, data: body, responseType: 'arraybuffer' }, true, customHeaders);
    }

    // ---- Automatic WLAN optimization (RRM) ----
    public async getRrmSetting(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/rrm/config', undefined, h);
    }
    public async setRrmSetting(payload: In<typeof rrmSettingPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/rrm/config', rrmSettingPayloadSchema.parse(payload), h);
    }
    /** APs that cannot take part in automatic WLAN optimization. */
    public async listRrmIncompatibleAps(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/rrm/incompatible', h);
    }

    // ---- WLAN optimization (RF planning) ----
    public async setRfPlanningConfig(payload: In<typeof rfPlanningConfigPayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/rfPlanning/config', rfPlanningConfigPayloadSchema.parse(payload), h);
    }
    public async setRfPlanningSchedule(payload: In<typeof rfPlanningSchedulePayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/rfPlanning/schedule/config', rfPlanningSchedulePayloadSchema.parse(payload), h);
    }
    public async listRfPlanningExcludedAps(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/rfPlanning/excludeAps', h, {}, CURRENT_PAGE);
    }
    /** Add APs to the excluded list; only the listed MACs are sent (selectType include). */
    public async addRfPlanningExcludedAps(apMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const macs = z.array(macSchema).min(1).parse(apMacs);
        return await this.send('PUT', siteId, '/rfPlanning/excludeAps', { delete: false, selectMacs: { selectType: 'include', macs } }, h);
    }
    /** Remove APs from the excluded list (6.3 ignores the PUT route's delete flag, so the delete route is used). */
    public async removeRfPlanningExcludedAps(apMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const macs = z.array(macSchema).min(1).parse(apMacs);
        return await this.send('POST', siteId, '/rfPlanning/excludeAps/delete', { selectType: 'include', macs }, h);
    }
    public async startRfPlanning(strategy: 0 | 1, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.optimizationStrategySchema.parse({ optimizationStrategy: optimizationStrategySchema.parse(strategy) });
        return await this.send('POST', siteId, '/cmd/rfPlanning/optimization', body, h);
    }
    public async startRrmOptimization(strategy: 0 | 1, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.optimizationStrategySchema.parse({ optimizationStrategy: optimizationStrategySchema.parse(strategy) });
        return await this.send('POST', siteId, '/cmd/rfPlanning/rrmOptimization', body, h);
    }
    public async cancelRfPlanning(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/cmd/rfPlanning/cancel', undefined, h);
    }

    // ---- WLAN optimization history ----
    /** Whether WLAN optimization has never been deployed in the site (firstDeploy). */
    public async getRfPlanningDeployHistory(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/rfplanning/history', undefined, h);
    }
    public async listRfPlanningRecentHistory(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/rfPlanning/history/last20times', undefined, h);
    }
    /** Run counts per hour (type 0) or per day (type 1) between start and end, in epoch milliseconds. */
    public async getRfPlanningHistoryTimeline(start: number, end: number, type: 0 | 1, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const params = { start: msSchema.parse(start), end: msSchema.parse(end), type: z.union([z.literal(0), z.literal(1)]).parse(type) };
        return await this.send('GET', siteId, '/rfPlanning/history/timeline', undefined, h, params);
    }
    public async listRfPlanningHistory(siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/planningHistory', h);
    }
    public async listRfPlanningHistoryByTime(start: number, end: number, siteId?: string, h?: CustomHeaders): Promise<unknown[]> {
        return await this.list(siteId, '/planningHistoryByTime', h, { start: msSchema.parse(start), end: msSchema.parse(end) }, CURRENT_PAGE);
    }
    public async getRfPlanningHistory(historyId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, `/planningHistory/${seg(historyId)}`, undefined, h);
    }
    /** Apply a run's recommended config (1) or the config it replaced (2). */
    public async applyRfPlanningHistory(historyId: string, appliedConfig: 1 | 2, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.appliedConfigSchema.parse({ appliedConfig: z.union([z.literal(1), z.literal(2)]).parse(appliedConfig) });
        return await this.send('POST', siteId, `/planningHistory/${seg(historyId)}`, body, h);
    }
    public async deleteRfPlanningHistory(historyId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/planningHistory/${seg(historyId)}`, undefined, h);
    }
    /** Delete the listed runs; 6.3 answers -1 unless the window (epoch ms) is sent too. */
    public async deleteRfPlanningHistories(historyIds: string[], start: number, end: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = { type: 'include', ids: z.array(idSchema).min(1).parse(historyIds), start: msSchema.parse(start), end: msSchema.parse(end) };
        return await this.send('POST', siteId, '/planningHistory/batch/delete', body, h);
    }
    /**
     * Export WLAN optimization runs as CSV: every run in the window, or only historyIds. 6.3 reads the
     * fields type, ids, format, start and end (not the documented history_ids/export_format) and answers
     * with a ZIP holding one CSV per run.
     */
    public async exportRfPlanningHistory(
        filter: { start: number; end: number; historyIds?: string[] },
        siteId?: string,
        h?: CustomHeaders
    ): Promise<RfPlanningExportFile[]> {
        const start = msSchema.parse(filter.start);
        const end = msSchema.parse(filter.end);
        const body =
            filter.historyIds === undefined
                ? { type: 'all', format: 0, start, end }
                : { type: 'include', ids: z.array(idSchema).min(1).parse(filter.historyIds), format: 0, start, end };
        const data = await this.exportFile(siteId, '/rfPlanning/history/export', body, h);
        const buffer = toBuffer(data);
        if (buffer === undefined || !isZip(buffer)) {
            const envelope = parseEnvelope(buffer, data);
            if (envelope !== undefined) this.request.ensureSuccess(envelope);
            throw new Error('The controller did not return the exported ZIP file.');
        }
        return readZipEntries(buffer).map((entry) => ({ name: entry.name, csv: entry.content.toString('utf8').replace(/^﻿/, '') }));
    }

    // ---- Automatic WLAN optimization dashboard ----
    public async getWlanOptimizationStatus(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/rfPlanning/dashboard/status', undefined, h);
    }
    /** Co-channel interference and AP density per band, for a window of at most one day. */
    public async getWlanOptimizationDashboard(start: number, end: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/rfPlanning/dashboard', undefined, h, dashboardWindow(start, end));
    }
    public async getWlanOptimizationDashboardHistory(start: number, end: number, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/rfPlanning/dashboard/history', undefined, h, dashboardWindow(start, end));
    }

    // ---- Site radio settings (reads in NetworkOperations) ----
    public async setRoamingSetting(payload: In<typeof schemas.siteRoamingSettingSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PATCH', siteId, '/roaming', schemas.siteRoamingSettingSchema.parse(payload), h);
    }
    public async setMeshSetting(payload: In<typeof schemas.siteMeshSettingSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PATCH', siteId, '/mesh', schemas.siteMeshSettingSchema.parse(payload), h);
    }
    public async setBandSteeringSetting(
        payload: In<typeof schemas.siteBandSteeringSettingSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PATCH', siteId, '/band-steering', schemas.siteBandSteeringSettingSchema.parse(payload), h);
    }
    public async setBeaconControlSetting(
        payload: In<typeof schemas.siteBeaconControlSettingSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PATCH', siteId, '/beacon-control', schemas.siteBeaconControlSettingSchema.parse(payload), h);
    }
}

function dashboardWindow(start: number, end: number): { start: number; end: number } {
    const window = { start: msSchema.parse(start), end: msSchema.parse(end) };
    if (window.end <= window.start || window.end - window.start > DASHBOARD_MAX_WINDOW_MS) {
        throw new Error('The dashboard window must end after it starts and span at most 24 hours (epoch milliseconds).');
    }
    return window;
}

function toBuffer(data: unknown): Buffer | undefined {
    if (Buffer.isBuffer(data)) return data;
    if (data instanceof ArrayBuffer) return Buffer.from(data);
    if (typeof data === 'string') return Buffer.from(data, 'utf8');
    return undefined;
}

function parseEnvelope(buffer: Buffer | undefined, data: unknown): OmadaApiResponse<unknown> | undefined {
    if (buffer === undefined) return data && typeof data === 'object' && 'errorCode' in data ? (data as OmadaApiResponse<unknown>) : undefined;
    try {
        const value = JSON.parse(buffer.toString('utf8')) as unknown;
        return value && typeof value === 'object' && 'errorCode' in value ? (value as OmadaApiResponse<unknown>) : undefined;
    } catch {
        return undefined;
    }
}

function seg(value: string): string {
    return encodeURIComponent(idSchema.parse(value));
}
