import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { upgradeScheduleSpec } from './upgradeScheduleShared.js';

const inputSchema = siteInputSchema.extend({
    scheduleId: z.string().trim().min(1).describe('Upgrade schedule ID (getUpgradeScheduleList).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteUpgradeSchedule' | 'getUpgradeScheduleList'>;

export function registerDeleteUpgradeScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteUpgradeSchedule',
        {
            description: 'Delete a firmware upgrade schedule. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteUpgradeSchedule',
            mutationSummary('delete-upgrade-schedule', (args) => String(args.scheduleId)),
            async ({ scheduleId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: upgradeScheduleSpec(client, siteId, customHeaders),
                    id: scheduleId,
                    dryRun,
                    write: () => client.deleteUpgradeSchedule(scheduleId, siteId, customHeaders),
                })
        )
    );
}
