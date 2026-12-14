import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runAction } from './resourceMutationShared.js';
import { readRfPlanningResult } from './rfPlanningShared.js';

const inputSchema = siteInputSchema.extend({ dryRun: dryRunSchema });

type Client = Pick<OmadaClient, 'getRadioFrequencyPlanningResult' | 'getWlanOptimizationStatus' | 'cancelRfPlanning'>;

export function registerCancelRfPlanningTool(server: McpServer, client: Client): void {
    server.registerTool(
        'cancelRfPlanning',
        {
            description:
                'Cancel the WLAN optimization run in progress; getRadioFrequencyPlanningResult then reports status 3. Settings a finished run already deployed stay; undo them with applyRfPlanningHistory. Defaults to a preview of the current status; set dryRun:false to cancel once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'cancelRfPlanning',
            mutationSummary('cancel-rf-planning', (args) => args.siteId ?? 'default-site'),
            async ({ siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'WLAN optimization cancel',
                    dryRun,
                    preflight: async () => ({
                        result: await readRfPlanningResult(client, siteId, customHeaders),
                        rrmStatus: await client.getWlanOptimizationStatus(siteId, customHeaders),
                    }),
                    write: () => client.cancelRfPlanning(siteId, customHeaders),
                })
        )
    );
}
