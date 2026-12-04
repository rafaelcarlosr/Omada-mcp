import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    dhcpSnoopEnable: z.boolean().describe('true turns DHCP snooping on for the site, false turns it off.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getDhcpSnoopingStatus' | 'setDhcpSnoopingStatus'>;

const WARNING =
    'With DHCP snooping on, switches filter DHCP on the ports chosen per switch; a DHCP server reached through such a port stops serving the hosts behind it.';

export function registerSetDhcpSnoopingStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setDhcpSnoopingStatus',
        {
            description: `Turn switch DHCP snooping on or off for the site. ${WARNING} Review listDhcpSnooping first. Defaults to a preview of getDhcpSnoopingStatus; set dryRun:false to apply once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setDhcpSnoopingStatus',
            mutationSummary('set-dhcp-snooping-status', (args) => args.siteId ?? 'default-site'),
            async ({ dhcpSnoopEnable, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'DHCP snooping status',
                    read: () => client.getDhcpSnoopingStatus(siteId, customHeaders),
                    payload: { dhcpSnoopEnable },
                    dryRun,
                    write: () => client.setDhcpSnoopingStatus({ dhcpSnoopEnable }, siteId, customHeaders),
                    warnings: dhcpSnoopEnable ? [WARNING] : [],
                })
        )
    );
}
