import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { rebootSchedulePayloadSchema } from '../omadaClient/schedules.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { rebootPayload, rebootScheduleFields, rebootScheduleSpec, rebootWarnings } from './rebootScheduleShared.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({ ...rebootScheduleFields, dryRun: dryRunSchema });

type Client = Pick<OmadaClient, 'createRebootSchedule' | 'listRebootSchedules'>;

export function registerCreateRebootScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createRebootSchedule',
        {
            description:
                'Create a daily, weekly or monthly reboot schedule for chosen devices. An enabled schedule reboots them every time it runs; create it with status false to review first. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createRebootSchedule',
            mutationSummary('create-reboot-schedule', (args) => String(args.name)),
            async ({ name, status, time, deviceMacs, siteId, customHeaders, dryRun }) => {
                const payload = rebootPayload(rebootSchedulePayloadSchema.parse({ name, status, time, deviceMacs }));
                return await runCreate({
                    spec: rebootScheduleSpec(client, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.createRebootSchedule(payload, siteId, customHeaders),
                    warnings: rebootWarnings(payload),
                });
            }
        )
    );
}
