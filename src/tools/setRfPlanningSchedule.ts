import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { occurrenceSchema } from '../omadaClient/requestSchemas.js';
import { rfPlanningSchedulePayloadSchema } from '../omadaClient/rfPlanning.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    scheduleEnable: z.boolean().describe('Run WLAN optimization on the schedule.'),
    occurrence: occurrenceSchema.describe(
        'When it runs: timingType 1 daily, 2 weekly (dayOfWeek 0 Sunday-6), 3 monthly (dayOfMonth 1-31), at hour (0-23) and minute (0-59).'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getRadioFrequencyPlanningConfig' | 'setRfPlanningSchedule'>;

export function registerSetRfPlanningScheduleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setRfPlanningSchedule',
        {
            description:
                'Change the WLAN optimization (RF planning) schedule: on or off, and daily, weekly or monthly at a given time. Each scheduled run can change AP channels, widths and power. The official API notes that the schedule function is temporarily offline; the controller stores and returns the setting. Defaults to a preview of the current config and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setRfPlanningSchedule',
            mutationSummary('set-rf-planning-schedule', (args) => args.siteId ?? 'default-site'),
            async ({ scheduleEnable, occurrence, siteId, customHeaders, dryRun }) => {
                const payload = rfPlanningSchedulePayloadSchema.parse({ scheduleEnable, occurrence });
                return await runSettings({
                    label: 'WLAN optimization schedule',
                    read: () => client.getRadioFrequencyPlanningConfig(siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setRfPlanningSchedule(payload, siteId, customHeaders),
                    warnings: scheduleEnable
                        ? ['Each scheduled run can change AP channels, widths and power; clients reconnect when their AP changes channel.']
                        : [],
                });
            }
        )
    );
}
