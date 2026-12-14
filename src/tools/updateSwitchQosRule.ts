import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchQosRulePayloadSchema } from '../omadaClient/switchQos.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';
import { QOS_RULE_PAYLOAD_DESCRIPTION, qosRuleSpec, sortQosRule, withDeviceFailures } from './switchQosShared.js';

const inputSchema = siteInputSchema.extend({
    ruleId: z.string().trim().min(1).describe('Switch QoS rule ID from listSwitchQosRules.'),
    payload: switchQosRulePayloadSchema.describe(
        `The complete rule; read it with listSwitchQosRules and send every field to keep. ${QOS_RULE_PAYLOAD_DESCRIPTION}`
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listSwitchQosRules' | 'updateSwitchQosRule'>;

export function registerUpdateSwitchQosRuleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateSwitchQosRule',
        {
            description:
                'Replace a switch QoS rule (match, queue, DSCP remark, bound ports). Its position is kept. Defaults to a preview of the differences; set dryRun:false to apply once and verify by reading the rules back. Switches that do not apply it are reported under deviceFailures.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateSwitchQosRule',
            mutationSummary('update-switch-qos-rule', (args) => String(args.ruleId)),
            async ({ ruleId, payload, siteId, customHeaders, dryRun }) => {
                const body = sortQosRule(payload) as typeof payload;
                return withDeviceFailures(
                    await runUpdate({
                        spec: qosRuleSpec(client, siteId, customHeaders),
                        id: ruleId,
                        payload: body,
                        dryRun,
                        write: () => client.updateSwitchQosRule(ruleId, body, siteId, customHeaders),
                    })
                );
            }
        )
    );
}
