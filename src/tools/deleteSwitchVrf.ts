import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { vrfSpec } from './switchRoutingShared.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    vrfId: z.string().trim().min(1).describe('VRF ID from listSwitchVrfs.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteSwitchVrf' | 'listSwitchVrfs'>;

export function registerDeleteSwitchVrfTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteSwitchVrf',
        {
            description:
                'Delete a switch VRF; interfaces and routes in it lose their routing context. Defaults to a preview of the VRF; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteSwitchVrf',
            mutationSummary('delete-switch-vrf', (args) => String(args.vrfId)),
            async ({ switchMac, vrfId, siteId, customHeaders, dryRun }) => {
                const mac = dashMac(switchMac);
                return await runDelete({
                    spec: vrfSpec(client, mac, siteId, customHeaders),
                    id: vrfId,
                    dryRun,
                    write: () => client.deleteSwitchVrf(mac, vrfId, siteId, customHeaders),
                });
            }
        )
    );
}
