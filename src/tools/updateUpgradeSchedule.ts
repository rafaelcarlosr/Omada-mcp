import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { upgradeSchedulePayloadSchema } from '../omadaClient/schedules.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { definedFields, dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';
import { schedulePayload, scheduleWarnings, upgradeScheduleFields, upgradeScheduleSpec } from './upgradeScheduleShared.js';

const inputSchema = siteInputSchema.extend({
    scheduleId: z.string().trim().min(1).describe('Upgrade schedule ID (getUpgradeScheduleList).'),
    ...upgradeScheduleFields,
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateUpgradeSchedule' | 'getUpgradeScheduleList'>;

export function registerUpdateUpgradeScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateUpgradeSchedule',
        {
            description:
                'Replace a firmware upgrade schedule (send every field: name, status, type, its time and deviceMacs). An enabled schedule upgrades and reboots the devices when it runs. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateUpgradeSchedule',
            mutationSummary('update-upgrade-schedule', (args) => String(args.scheduleId)),
            async ({ scheduleId, name, status, type, nextExecuteTime, occurrenceTime, deviceMacs, siteId, customHeaders, dryRun }) => {
                const parsed = upgradeSchedulePayloadSchema.parse(definedFields({ name, status, type, nextExecuteTime, occurrenceTime, deviceMacs }));
                const payload = schedulePayload(parsed);
                return await runUpdate({
                    spec: upgradeScheduleSpec(client, siteId, customHeaders),
                    id: scheduleId,
                    payload,
                    dryRun,
                    write: () => client.updateUpgradeSchedule(scheduleId, payload as typeof parsed, siteId, customHeaders),
                    warnings: scheduleWarnings(parsed),
                });
            }
        )
    );
}
