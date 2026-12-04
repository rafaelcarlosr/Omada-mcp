import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';

import type { RequestHandler } from './request.js';
import type { SiteOperations } from './site.js';

const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');

/** When a repeating schedule runs: daily, weekly (dayOfWeek 0 Sunday-6) or monthly (dayOfMonth 1-31). */
export const upgradeOccurrenceSchema = z
    .object({
        timingType: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        dayOfWeek: z.number().int().min(0).max(6).optional(),
        dayOfMonth: z.number().int().min(1).max(31).optional(),
        hour: z.number().int().min(0).max(23),
        minute: z.number().int().min(0).max(59),
    })
    .strict()
    .superRefine((time, ctx) => {
        const issue = (path: string, message: string): void => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
        if (time.timingType === 2 && time.dayOfWeek === undefined) issue('dayOfWeek', 'A weekly schedule (timingType 2) needs dayOfWeek.');
        if (time.timingType !== 2 && time.dayOfWeek !== undefined) issue('dayOfWeek', 'dayOfWeek applies only to timingType 2.');
        if (time.timingType === 3 && time.dayOfMonth === undefined) issue('dayOfMonth', 'A monthly schedule (timingType 3) needs dayOfMonth.');
        if (time.timingType !== 3 && time.dayOfMonth !== undefined) issue('dayOfMonth', 'dayOfMonth applies only to timingType 3.');
    });

/**
 * A firmware upgrade schedule: type 0 runs once at nextExecuteTime (epoch milliseconds, in the future), type 1 repeats
 * at occurrenceTime. 6.3 refuses a past time (-34551) and a one-time schedule without nextExecuteTime (-1001).
 */
/** A reboot schedule: daily, weekly or monthly at a time. 6.3 refuses an empty device list (-1) and a duplicate name (-33006). */
export const rebootSchedulePayloadSchema = z
    .object({
        name: z.string().trim().min(1).max(128),
        status: z.boolean(),
        deviceMacs: z.array(macSchema).min(1),
        time: upgradeOccurrenceSchema,
    })
    .strict();

export const upgradeSchedulePayloadSchema = z
    .object({
        name: z.string().regex(/^[^ ]$|^[^ ].{0,126}[^ ]$/, 'Names are 1-128 characters with no leading or trailing space.'),
        status: z.boolean(),
        type: z.union([z.literal(0), z.literal(1)]),
        nextExecuteTime: z.number().int().positive().optional(),
        occurrenceTime: upgradeOccurrenceSchema.optional(),
        deviceMacs: z.array(macSchema).min(1),
    })
    .strict()
    .superRefine((schedule, ctx) => {
        const issue = (path: string, message: string): void => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
        if (schedule.type === 0 && schedule.nextExecuteTime === undefined)
            issue('nextExecuteTime', 'A one-time schedule (type 0) needs nextExecuteTime.');
        if (schedule.type === 0 && schedule.occurrenceTime) issue('occurrenceTime', 'occurrenceTime applies only to a repeating schedule (type 1).');
        if (schedule.type === 1 && !schedule.occurrenceTime) issue('occurrenceTime', 'A repeating schedule (type 1) needs occurrenceTime.');
        if (schedule.type === 1 && schedule.nextExecuteTime !== undefined) issue('nextExecuteTime', 'nextExecuteTime applies only to type 0.');
        if (schedule.nextExecuteTime !== undefined && schedule.nextExecuteTime < 1e11) {
            issue('nextExecuteTime', 'nextExecuteTime is epoch milliseconds, not seconds.');
        }
    });

/**
 * Schedule operations for the Omada API.
 * Covers upgrade, reboot, PoE, and port schedules.
 */
export class ScheduleOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string) => string
    ) {}

    /**
     * Get upgrade schedule list for a site.
     * OperationId: getUpgradeScheduleList
     */
    public async getUpgradeScheduleList(siteId?: string, customHeaders?: CustomHeaders): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/upgrade-schedules`);
        const response = await this.request.get<OmadaApiResponse<unknown>>(path, undefined, customHeaders);
        return this.request.ensureSuccess(response);
    }

    public async createUpgradeSchedule(
        payload: z.input<typeof upgradeSchedulePayloadSchema>,
        siteId?: string,
        customHeaders?: CustomHeaders
    ): Promise<unknown> {
        const data = upgradeSchedulePayloadSchema.parse(payload);
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/upgrade-schedules`);
        return this.request.ensureSuccess(await this.request.post<OmadaApiResponse<unknown>>(path, data, customHeaders));
    }

    /** Replaces the whole schedule. */
    public async updateUpgradeSchedule(
        scheduleId: string,
        payload: z.input<typeof upgradeSchedulePayloadSchema>,
        siteId?: string,
        customHeaders?: CustomHeaders
    ): Promise<unknown> {
        const data = upgradeSchedulePayloadSchema.parse(payload);
        const id = z.string().trim().min(1).parse(scheduleId);
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/upgrade-schedules/${encodeURIComponent(id)}`);
        return this.request.ensureSuccess(await this.request.put<OmadaApiResponse<unknown>>(path, data, customHeaders));
    }

    public async deleteUpgradeSchedule(scheduleId: string, siteId?: string, customHeaders?: CustomHeaders): Promise<unknown> {
        const id = z.string().trim().min(1).parse(scheduleId);
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/upgrade-schedules/${encodeURIComponent(id)}`);
        return this.request.ensureSuccess(await this.request.delete<OmadaApiResponse<unknown>>(path, customHeaders));
    }

    /**
     * Get reboot schedule list for a site template.
     * OperationId: getRebootScheduleList_1
     */
    public async getRebootScheduleList(siteTemplateId: string, customHeaders?: CustomHeaders): Promise<unknown> {
        const path = this.buildPath(`/sitetemplates/${encodeURIComponent(siteTemplateId)}/reboot-schedules`);
        const response = await this.request.get<OmadaApiResponse<unknown>>(path, undefined, customHeaders);
        return this.request.ensureSuccess(response);
    }

    /**
     * Get PoE schedule list for a site.
     * OperationId: getPoeScheduleList
     */
    public async getPoeScheduleList(siteId?: string, customHeaders?: CustomHeaders): Promise<unknown[]> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/poe-schedules`);
        return await this.request.fetchPaginated<unknown>(path, {}, customHeaders);
    }

    /**
     * Get port schedule list for a site.
     * OperationId: getPortScheduleList
     */
    public async getPortScheduleList(siteId?: string, customHeaders?: CustomHeaders): Promise<unknown[]> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/port-schedules`);
        return await this.request.fetchPaginated<unknown>(path, {}, customHeaders);
    }

    /**
     * Get port schedule ports for a site.
     * OperationId: getPortSchedulePorts
     */
    public async getPortSchedulePorts(siteId?: string, customHeaders?: CustomHeaders): Promise<unknown> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        const path = this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}/port-status-ports`);
        const response = await this.request.get<OmadaApiResponse<unknown>>(path, undefined, customHeaders);
        return this.request.ensureSuccess(response);
    }
}
