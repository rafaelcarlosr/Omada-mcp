import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { rebootScheduleSpec } from './rebootScheduleShared.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    scheduleId: z.string().trim().min(1).describe('Reboot schedule ID (listRebootSchedules).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteRebootSchedule' | 'listRebootSchedules'>;

export function registerDeleteRebootScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteRebootSchedule',
        {
            description: 'Delete a reboot schedule. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteRebootSchedule',
            mutationSummary('delete-reboot-schedule', (args) => String(args.scheduleId)),
            async ({ scheduleId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: rebootScheduleSpec(client, siteId, customHeaders),
                    id: scheduleId,
                    dryRun,
                    write: () => client.deleteRebootSchedule(scheduleId, siteId, customHeaders),
                })
        )
    );
}
