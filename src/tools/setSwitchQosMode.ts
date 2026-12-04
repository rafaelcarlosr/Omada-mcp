import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchQosModePayloadSchema } from '../omadaClient/switchQos.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    payload: switchQosModePayloadSchema.describe(
        'qosMode 0 profile-based QoS (old), 1 QoS rules (new); completed 1 finishes the move to rules, 0 keeps it in preview.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getSwitchQosMode' | 'setSwitchQosMode'>;

export function registerSetSwitchQosModeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setSwitchQosMode',
        {
            description:
                'Switch the site between profile-based switch QoS and QoS rules. Every switch re-provisions its QoS, and rules or profiles of the other mode stop applying. Moving back after completing the move may not be possible on every controller; not exercised in the lab. Defaults to a preview of getSwitchQosMode; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setSwitchQosMode',
            mutationSummary('set-switch-qos-mode', (args) => args.siteId ?? 'default-site'),
            async ({ payload, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'switch QoS mode',
                    read: () => client.getSwitchQosMode(siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setSwitchQosMode(payload, siteId, customHeaders),
                    warnings: ['Every switch re-provisions its QoS; the rules or profiles of the other mode stop applying.'],
                })
        )
    );
}
