import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchVrfCreatePayloadSchema } from '../omadaClient/switchRouting.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { definedFields, dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { vrfSpec } from './switchRoutingShared.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    vrfId: z.string().trim().min(1).describe('VRF ID from listSwitchVrfs.'),
    vrf: switchVrfCreatePayloadSchema.shape.vrf.optional().describe('New VRF name.'),
    ipv6Enable: z.boolean().optional().describe('Whether the VRF also routes IPv6.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listSwitchVrfs' | 'updateSwitchVrf'>;

export function registerUpdateSwitchVrfTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateSwitchVrf',
        {
            description:
                'Rename a switch VRF or turn its IPv6 on or off. Defaults to a preview of the current VRF; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateSwitchVrf',
            mutationSummary('update-switch-vrf', (args) => String(args.vrfId)),
            async ({ switchMac, vrfId, vrf, ipv6Enable, siteId, customHeaders, dryRun }) => {
                const payload = definedFields({ vrf, ipv6Enable });
                if (Object.keys(payload).length === 0) throw new Error('Send vrf, ipv6Enable or both. No request was sent.');
                const mac = dashMac(switchMac);
                return await runUpdate({
                    spec: vrfSpec(client, mac, siteId, customHeaders),
                    id: vrfId,
                    payload,
                    dryRun,
                    write: () => client.updateSwitchVrf(mac, vrfId, payload, siteId, customHeaders),
                });
            }
        )
    );
}
