import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { classRulePayloadSchema } from '../omadaClient/siteExtras.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { CLASS_RULE_WARNING, classRuleSpec } from './gatewayQosClassRuleShared.js';
import { definedFields, dryRunSchema, mutationSummary, pick, runUpdate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    ruleId: z.string().trim().min(1).describe('Class rule ID (getGatewayQosClassRules).'),
    changes: classRulePayloadSchema.partial().describe('Fields to change; the rest keep their current values (6.3 replaces the whole rule).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateGatewayQosClassRule' | 'getGatewayQosClassRules'>;

export function registerUpdateGatewayQosClassRuleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateGatewayQosClassRule',
        {
            description: `Change a gateway QoS class rule; fields left out keep their current values. ${CLASS_RULE_WARNING} Defaults to a preview; set dryRun:false to apply once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateGatewayQosClassRule',
            mutationSummary('update-gateway-qos-class-rule', (args) => String(args.ruleId)),
            async ({ ruleId, changes, siteId, customHeaders, dryRun }) => {
                const requested = definedFields(changes);
                if (!Object.keys(requested).length) throw new Error('Send at least one field to change.');
                let merged: z.output<typeof classRulePayloadSchema> | undefined;
                return await runUpdate({
                    spec: classRuleSpec(client, siteId, customHeaders),
                    id: ruleId,
                    payload: requested,
                    dryRun,
                    guard: (record) => {
                        merged = classRulePayloadSchema.parse({ ...pick(record, Object.keys(classRulePayloadSchema.shape)), ...requested });
                    },
                    write: async () => await client.updateGatewayQosClassRule(ruleId, merged as NonNullable<typeof merged>, siteId, customHeaders),
                    warnings: [CLASS_RULE_WARNING],
                });
            }
        )
    );
}
