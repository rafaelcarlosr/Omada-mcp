import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { type rebootSchedulePayloadSchema, upgradeOccurrenceSchema } from '../omadaClient/schedules.js';
import { deviceMacSchema } from '../server/common.js';
import type { CustomHeaders } from '../types/index.js';
import type { RecordLike, ResourceSpec } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { emptyAsList } from './upgradeScheduleShared.js';

export const rebootScheduleFields = {
    name: z.string().describe('Name, 1-128 characters, unique in the site.'),
    status: z.boolean().describe('Enabled. An enabled schedule reboots the devices every time it runs.'),
    time: upgradeOccurrenceSchema.describe('timingType 1 daily, 2 weekly (dayOfWeek 0 Sunday-6), 3 monthly (dayOfMonth 1-31), with hour and minute.'),
    deviceMacs: z.array(deviceMacSchema).min(1).describe('Devices to reboot (AA-BB-CC-DD-EE-FF).'),
};

type Payload = z.input<typeof rebootSchedulePayloadSchema>;

/** Reboot schedules of a site, unique by name; device MACs compared sorted. 6.3 answers an empty list without result. */
export function rebootScheduleSpec(
    client: Pick<OmadaClient, 'listRebootSchedules'>,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return {
        label: 'reboot schedule',
        list: async () => emptyAsList(await client.listRebootSchedules(siteId, h)),
        normalize: (record) => (Array.isArray(record.deviceMacs) ? { ...record, deviceMacs: record.deviceMacs.map(String).sort() } : record),
    };
}

/** The payload as sent and verified: dashed, sorted, de-duplicated device MACs. */
export function rebootPayload(payload: Payload): Payload & RecordLike {
    return { ...payload, deviceMacs: [...new Set(payload.deviceMacs.map(dashMac))].sort() };
}

export function rebootWarnings(payload: Payload): string[] {
    return payload.status ? ['Enabled: the devices reboot every time the schedule runs, dropping their clients and downstream links.'] : [];
}
