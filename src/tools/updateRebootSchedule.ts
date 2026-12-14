import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { rebootSchedulePayloadSchema } from '../omadaClient/schedules.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { rebootPayload, rebootScheduleFields, rebootScheduleSpec, rebootWarnings } from './rebootScheduleShared.js';
import { dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    scheduleId: z.string().trim().min(1).describe('Reboot schedule ID (listRebootSchedules).'),
    ...rebootScheduleFields,
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateRebootSchedule' | 'listRebootSchedules'>;

export function registerUpdateRebootScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateRebootSchedule',
        {
            description:
                'Replace a reboot schedule (send every field: name, status, time and deviceMacs). An enabled schedule reboots the devices every time it runs. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateRebootSchedule',
            mutationSummary('update-reboot-schedule', (args) => String(args.scheduleId)),
            async ({ scheduleId, name, status, time, deviceMacs, siteId, customHeaders, dryRun }) => {
                const payload = rebootPayload(rebootSchedulePayloadSchema.parse({ name, status, time, deviceMacs }));
                return await runUpdate({
                    spec: rebootScheduleSpec(client, siteId, customHeaders),
                    id: scheduleId,
                    payload,
                    dryRun,
                    write: () => client.updateRebootSchedule(scheduleId, payload, siteId, customHeaders),
                    warnings: rebootWarnings(payload),
                });
            }
        )
    );
}
