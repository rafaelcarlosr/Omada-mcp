import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, pick, type RecordLike } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Run id (planningHistroyId) from listRfPlanningHistory.'),
    appliedConfig: z
        .union([z.literal(1), z.literal(2)])
        .describe('1 deploys the recommended config of the run, 2 restores the config the run replaced.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getRfPlanningHistory' | 'applyRfPlanningHistory'>;

export function registerApplyRfPlanningHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'applyRfPlanningHistory',
        {
            description:
                'Deploy the recommended config of a WLAN optimization run (1), or restore the config it replaced (2): the original channel, width and power of each AP in that run. Restoring sets the channels the APs used then as fixed channels, even if they were automatic before. Defaults to a preview of the per-AP original and recommended values; set dryRun:false to apply once and verify that the run reports the chosen config as current.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'applyRfPlanningHistory',
            mutationSummary('apply-rf-planning-history', (args) => String(args.historyId)),
            async ({ historyId, appliedConfig, siteId, customHeaders, dryRun }) => {
                const read = async (): Promise<RecordLike> => {
                    const detail = await client.getRfPlanningHistory(historyId, siteId, customHeaders);
                    if (!isRecord(detail)) throw new Error(`WLAN optimization run ${historyId} returned no detail. No request was sent.`);
                    return detail;
                };
                const detail = await read();
                const target = { ...pick(detail, ['time', 'currentConfig', 'successDevices', 'failDevices']), aps: detail.data, appliedConfig };
                if (dryRun) return { accepted: true, dryRun: true, target };
                if (detail.currentConfig === appliedConfig) {
                    return { noOp: true, writeAcknowledged: false, target, verification: { status: 'verified', attempts: 0, differences: [] } };
                }
                return await applyAndVerify({
                    label: 'WLAN optimization run',
                    action: 'update',
                    write: () => client.applyRfPlanningHistory(historyId, appliedConfig, siteId, customHeaders),
                    read: async () => pick(await read(), ['currentConfig']),
                    requested: { currentConfig: appliedConfig },
                });
            }
        )
    );
}
