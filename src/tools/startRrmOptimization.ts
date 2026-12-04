import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { optimizationStrategySchema } from '../omadaClient/rfPlanning.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runAction, toRecords } from './resourceMutationShared.js';
import { RF_PLANNING_RUNNING, readRfPlanningResult } from './rfPlanningShared.js';

const inputSchema = siteInputSchema.extend({
    strategy: optimizationStrategySchema,
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getRadioFrequencyPlanningResult' | 'getRrmSetting' | 'listRrmIncompatibleAps' | 'startRrmOptimization'>;

export function registerStartRrmOptimizationTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startRrmOptimization',
        {
            description:
                'Start an automatic WLAN optimization (RRM) run now on the RRM-capable APs of the site (listRrmIncompatibleAps shows the others). It can change channels, widths and power. getWlanOptimizationStatus and the RRM dashboard show its progress; cancelRfPlanning stops it, but the controller can keep refusing RRM setting changes (-34803) for a long time afterwards (about 70 minutes in the lab, clearing on its own). Defaults to a preview; set dryRun:false to start once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startRrmOptimization',
            mutationSummary('start-rrm-optimization', (args) => args.siteId ?? 'default-site'),
            async ({ strategy, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'RRM optimization',
                    dryRun,
                    preflight: async () => {
                        const result = await readRfPlanningResult(client, siteId, customHeaders);
                        if (result.status === RF_PLANNING_RUNNING) {
                            throw new Error('A WLAN optimization run is already in progress; wait for it or cancelRfPlanning. No request was sent.');
                        }
                        const incompatible = toRecords(await client.listRrmIncompatibleAps(siteId, customHeaders));
                        return {
                            strategy,
                            rrm: await client.getRrmSetting(siteId, customHeaders),
                            incompatibleAps: incompatible.map((ap) => ap.mac),
                        };
                    },
                    write: () => client.startRrmOptimization(strategy, siteId, customHeaders),
                    warnings: ['APs that take part can change channel, width and power; their clients disconnect briefly.'],
                })
        )
    );
}
