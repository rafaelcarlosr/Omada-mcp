import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';
import { qosRuleSpec, withDeviceFailures } from './switchQosShared.js';

const inputSchema = siteInputSchema.extend({
    ruleId: z.string().trim().min(1).describe('Switch QoS rule ID from listSwitchQosRules.'),
    status: z.boolean().describe('true enables the rule, false disables it.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listSwitchQosRules' | 'setSwitchQosRuleStatus'>;

export function registerSetSwitchQosRuleStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setSwitchQosRuleStatus',
        {
            description:
                'Enable or disable one switch QoS rule without resending it. Defaults to a preview; set dryRun:false to apply once and verify by reading the rules back.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setSwitchQosRuleStatus',
            mutationSummary('set-switch-qos-rule-status', (args) => String(args.ruleId)),
            async ({ ruleId, status, siteId, customHeaders, dryRun }) =>
                withDeviceFailures(
                    await runUpdate({
                        spec: qosRuleSpec(client, siteId, customHeaders),
                        id: ruleId,
                        payload: { status },
                        dryRun,
                        write: () => client.setSwitchQosRuleStatus(ruleId, status, siteId, customHeaders),
                    })
                )
        )
    );
}
