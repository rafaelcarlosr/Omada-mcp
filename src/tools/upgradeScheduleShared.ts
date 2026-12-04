import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { upgradeOccurrenceSchema, type upgradeSchedulePayloadSchema } from '../omadaClient/schedules.js';
import { deviceMacSchema } from '../server/common.js';
import type { CustomHeaders } from '../types/index.js';
import type { RecordLike, ResourceSpec } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

export const upgradeScheduleFields = {
    name: z.string().describe('Name, 1-128 characters with no leading or trailing space, unique in the site.'),
    status: z.boolean().describe('Enabled. An enabled schedule upgrades the devices when it runs.'),
    type: z.union([z.literal(0), z.literal(1)]).describe('0 run once at nextExecuteTime, 1 repeat at occurrenceTime.'),
    nextExecuteTime: z.number().int().positive().optional().describe('Type 0: when to run, epoch milliseconds in the future.'),
    occurrenceTime: upgradeOccurrenceSchema
        .optional()
        .describe('Type 1: timingType 1 daily, 2 weekly (dayOfWeek 0 Sunday-6), 3 monthly (dayOfMonth 1-31), with hour and minute.'),
    deviceMacs: z.array(deviceMacSchema).min(1).describe('Devices to upgrade (AA-BB-CC-DD-EE-FF).'),
};

type Payload = z.input<typeof upgradeSchedulePayloadSchema>;

/** 6.3 omits result for an empty list, which the request layer returns as {}. */
export function emptyAsList(value: unknown): unknown {
    return value === undefined || value === null || (typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0)
        ? []
        : value;
}

/** Upgrade schedules of a site, unique by name; device MACs compared sorted. */
export function upgradeScheduleSpec(
    client: Pick<OmadaClient, 'getUpgradeScheduleList'>,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return {
        label: 'upgrade schedule',
        list: async () => emptyAsList(await client.getUpgradeScheduleList(siteId, h)),
        normalize: (record) => (Array.isArray(record.deviceMacs) ? { ...record, deviceMacs: record.deviceMacs.map(String).sort() } : record),
    };
}

/** The payload as sent and verified: dashed, sorted, de-duplicated device MACs; a past one-time run is refused. */
export function schedulePayload(payload: Payload, now = Date.now()): RecordLike {
    if (payload.nextExecuteTime !== undefined && payload.nextExecuteTime <= now) {
        throw new Error('nextExecuteTime is in the past; 6.3 refuses it (-34551). No request was sent.');
    }
    return { ...payload, deviceMacs: [...new Set(payload.deviceMacs.map(dashMac))].sort() };
}

export function scheduleWarnings(payload: Payload): string[] {
    return payload.status
        ? ['Enabled: when it runs, the controller upgrades these devices to their latest firmware; they reboot and drop their clients.']
        : [];
}
