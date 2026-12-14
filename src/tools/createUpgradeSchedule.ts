import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { upgradeSchedulePayloadSchema } from '../omadaClient/schedules.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { definedFields, dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { schedulePayload, scheduleWarnings, upgradeScheduleFields, upgradeScheduleSpec } from './upgradeScheduleShared.js';

const inputSchema = siteInputSchema.extend({ ...upgradeScheduleFields, dryRun: dryRunSchema });

type Client = Pick<OmadaClient, 'createUpgradeSchedule' | 'getUpgradeScheduleList'>;

export function registerCreateUpgradeScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createUpgradeSchedule',
        {
            description:
                'Create a firmware upgrade schedule for chosen devices, once (type 0, nextExecuteTime in epoch milliseconds) or repeating (type 1). An enabled schedule upgrades and reboots the devices when it runs; create it with status false to review first. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createUpgradeSchedule',
            mutationSummary('create-upgrade-schedule', (args) => String(args.name)),
            async ({ name, status, type, nextExecuteTime, occurrenceTime, deviceMacs, siteId, customHeaders, dryRun }) => {
                const parsed = upgradeSchedulePayloadSchema.parse(definedFields({ name, status, type, nextExecuteTime, occurrenceTime, deviceMacs }));
                const payload = schedulePayload(parsed);
                return await runCreate({
                    spec: upgradeScheduleSpec(client, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.createUpgradeSchedule(payload as typeof parsed, siteId, customHeaders),
                    warnings: scheduleWarnings(parsed),
                });
            }
        )
    );
}
