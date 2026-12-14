import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchProfilePayloadSchema } from '../omadaClient/switchProfiles.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { checkNetworkFields, switchProfileSpec } from './switchProfileShared.js';

const inputSchema = siteInputSchema.extend({
    payload: switchProfilePayloadSchema.describe(
        'Switch profile (official LanProfileSettingOpenApiVO, v2). Required: name, poe (0 off, 1 on, 2 keep), dot1x (0 unauthorized, 1 authorized, 2 auto), portIsolationEnable, lldpMedEnable, bandWidthCtrlType (0 off, 1 rate limit, 2 storm control), spanningTreeEnable, loopbackDetectEnable and untagNetworkIds (may be empty). Network fields (networkTagsSetting 0 allow all, 1 block all, 2 custom; tagNetworkIds; untagNetworkIds) apply only with vlanConfigEnable: true.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createSwitchProfile' | 'listSwitchProfiles'>;

export function registerCreateSwitchProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createSwitchProfile',
        {
            description:
                'Create a switch port profile (v2) with its networks, PoE, 802.1X, isolation, bandwidth and spanning tree settings. Ports use it only once assigned. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createSwitchProfile',
            mutationSummary('create-switch-profile', (args) => String((args.payload as { name?: unknown } | undefined)?.name ?? 'profile')),
            async ({ payload, siteId, customHeaders, dryRun }) => {
                checkNetworkFields(payload, payload.vlanConfigEnable);
                return await runCreate({
                    spec: switchProfileSpec(client, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.createSwitchProfile(payload, siteId, customHeaders),
                });
            }
        )
    );
}
