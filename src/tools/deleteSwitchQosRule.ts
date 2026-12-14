import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { qosRuleSpec } from './switchQosShared.js';

const inputSchema = siteInputSchema.extend({
    ruleId: z.string().trim().min(1).describe('Switch QoS rule ID from listSwitchQosRules.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteSwitchQosRule' | 'listSwitchQosRules'>;

export function registerDeleteSwitchQosRuleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteSwitchQosRule',
        {
            description:
                'Delete a switch QoS rule; its traffic falls back to the default queue mapping. Defaults to a preview of the rule; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteSwitchQosRule',
            mutationSummary('delete-switch-qos-rule', (args) => String(args.ruleId)),
            async ({ ruleId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: qosRuleSpec(client, siteId, customHeaders),
                    id: ruleId,
                    dryRun,
                    write: () => client.deleteSwitchQosRule(ruleId, siteId, customHeaders),
                })
        )
    );
}
