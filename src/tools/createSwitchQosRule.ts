import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchQosRulePayloadSchema } from '../omadaClient/switchQos.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { QOS_RULE_PAYLOAD_DESCRIPTION, qosRuleSpec, sortQosRule, withDeviceFailures } from './switchQosShared.js';

const inputSchema = siteInputSchema.extend({
    payload: switchQosRulePayloadSchema.describe(QOS_RULE_PAYLOAD_DESCRIPTION),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createSwitchQosRule' | 'listSwitchQosRules'>;

export function registerCreateSwitchQosRuleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createSwitchQosRule',
        {
            description:
                'Create a switch QoS rule that puts matching traffic (a LAN network, switch ports or a custom protocol/DSCP/port match) into a queue, optionally remarking DSCP. New rules go last; change the order with reorderSwitchQosRules. The site must be in QoS-rule mode (getSwitchQosMode). Defaults to a preview; set dryRun:false to create once and verify by reading the rules back. Switches that do not apply the rule are reported under deviceFailures.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createSwitchQosRule',
            mutationSummary('create-switch-qos-rule', (args) => String((args.payload as { name?: unknown } | undefined)?.name ?? 'switch QoS rule')),
            async ({ payload, siteId, customHeaders, dryRun }) => {
                const body = sortQosRule(payload) as typeof payload;
                return withDeviceFailures(
                    await runCreate({
                        spec: qosRuleSpec(client, siteId, customHeaders),
                        payload: body,
                        dryRun,
                        write: () => client.createSwitchQosRule(body, siteId, customHeaders),
                    })
                );
            }
        )
    );
}
