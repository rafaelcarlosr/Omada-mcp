import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchVrfCreatePayloadSchema } from '../omadaClient/switchRouting.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { vrfSpec } from './switchRoutingShared.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    vrf: switchVrfCreatePayloadSchema.shape.vrf.describe('VRF name: 1-15 letters, digits or .-_@+ (not "." or "..").'),
    ipv6Enable: switchVrfCreatePayloadSchema.shape.ipv6Enable.describe('Whether the VRF also routes IPv6. IPv4 is always on.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createSwitchVrf' | 'listSwitchVrfs'>;

export function registerCreateSwitchVrfTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createSwitchVrf',
        {
            description:
                'Add a VRF to a switch. The VRF list is read first; switches without VRF support refuse it (-1001), so nothing is sent to them (6.3 would otherwise store a VRF such a switch cannot run). Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createSwitchVrf',
            mutationSummary('create-switch-vrf', (args) => String(args.switchMac)),
            async ({ switchMac, vrf, ipv6Enable, siteId, customHeaders, dryRun }) => {
                const mac = dashMac(switchMac);
                return await runCreate({
                    spec: vrfSpec(client, mac, siteId, customHeaders),
                    payload: { vrf, ipv6Enable },
                    dryRun,
                    write: () => client.createSwitchVrf(mac, { vrf, ipv6Enable }, siteId, customHeaders),
                });
            }
        )
    );
}
