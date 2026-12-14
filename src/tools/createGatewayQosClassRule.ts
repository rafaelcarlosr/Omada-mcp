import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { classRulePayloadSchema } from '../omadaClient/siteExtras.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { CLASS_RULE_WARNING, classRuleSpec } from './gatewayQosClassRuleShared.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    payload: classRulePayloadSchema.describe(
        'Class rule (official ClassRuleOpenApiVO): enable, ipVersion (0 IPv4, 1 IPv6), localIp and remoteIp (IP or IPv6 group IDs from listGroupProfiles), dscp ("any" or a DSCP value), serviceType (gateway QoS service ID, e.g. BI-ST-HTTP) and classType (1-3).'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createGatewayQosClassRule' | 'getGatewayQosClassRules'>;

export function registerCreateGatewayQosClassRuleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createGatewayQosClassRule',
        {
            description: `Create a gateway QoS class rule. ${CLASS_RULE_WARNING} Defaults to a preview; set dryRun:false to create once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createGatewayQosClassRule',
            mutationSummary(
                'create-gateway-qos-class-rule',
                (args) => `class ${String((args.payload as { classType?: unknown } | undefined)?.classType)}`
            ),
            async ({ payload, siteId, customHeaders, dryRun }) =>
                await runCreate({
                    spec: classRuleSpec(client, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.createGatewayQosClassRule(payload, siteId, customHeaders),
                    warnings: [CLASS_RULE_WARNING],
                })
        )
    );
}
