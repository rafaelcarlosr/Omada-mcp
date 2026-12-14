import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { optimizationStrategySchema } from '../omadaClient/rfPlanning.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, pick, runAction } from './resourceMutationShared.js';
import { RF_PLANNING_RUNNING, RF_PLANNING_STATUS_NOTE, readExcludedApMacs, readRfPlanningResult } from './rfPlanningShared.js';
import { isRecord } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    strategy: optimizationStrategySchema,
    dryRun: dryRunSchema,
});

type Client = Pick<
    OmadaClient,
    | 'getRadioFrequencyPlanningResult'
    | 'getRadioFrequencyPlanningConfig'
    | 'getRfPlanningDeployHistory'
    | 'listRfPlanningExcludedAps'
    | 'startRfPlanning'
>;

export function registerStartRfPlanningTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startRfPlanning',
        {
            description: `Start a WLAN optimization (RF planning) run: the APs of the site that are not excluded scan their surroundings, then the controller deploys new channels, widths and power as configured (getRadioFrequencyPlanningConfig). ${RF_PLANNING_STATUS_NOTE} A run took about 5 minutes on one AP in the lab. The controller needs an SSID on the bands (-34806 "No APs available" otherwise). Undo with applyRfPlanningHistory (appliedConfig 2). Defaults to a preview; set dryRun:false to start once.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startRfPlanning',
            mutationSummary('start-rf-planning', (args) => args.siteId ?? 'default-site'),
            async ({ strategy, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'WLAN optimization',
                    dryRun,
                    preflight: async () => {
                        const result = await readRfPlanningResult(client, siteId, customHeaders);
                        if (result.status === RF_PLANNING_RUNNING) {
                            throw new Error('A WLAN optimization run is already in progress; wait for it or cancelRfPlanning. No request was sent.');
                        }
                        const config = await client.getRadioFrequencyPlanningConfig(siteId, customHeaders);
                        const history = await client.getRfPlanningDeployHistory(siteId, customHeaders);
                        return {
                            strategy,
                            firstDeploy: isRecord(history) ? history.firstDeploy : undefined,
                            config: isRecord(config)
                                ? pick(config, ['mode', 'channelDeployEnable', 'channelWidthDeployEnable', 'bandDeployEnable', 'powerAdjustEnable'])
                                : config,
                            excludedAps: await readExcludedApMacs(client, siteId, customHeaders),
                        };
                    },
                    write: () => client.startRfPlanning(strategy, siteId, customHeaders),
                    warnings: [
                        'APs scan during the run and then change channel, width and power; their clients disconnect briefly. Excluded APs are left alone.',
                    ],
                })
        )
    );
}
