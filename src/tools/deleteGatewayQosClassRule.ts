import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { classRuleSpec } from './gatewayQosClassRuleShared.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    ruleId: z.string().trim().min(1).describe('Class rule ID (getGatewayQosClassRules).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteGatewayQosClassRule' | 'getGatewayQosClassRules'>;

export function registerDeleteGatewayQosClassRuleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteGatewayQosClassRule',
        {
            description: 'Delete a gateway QoS class rule. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteGatewayQosClassRule',
            mutationSummary('delete-gateway-qos-class-rule', (args) => String(args.ruleId)),
            async ({ ruleId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: classRuleSpec(client, siteId, customHeaders),
                    id: ruleId,
                    dryRun,
                    write: () => client.deleteGatewayQosClassRule(ruleId, siteId, customHeaders),
                })
        )
    );
}
