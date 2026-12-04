import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC from listDhcpSnoopingSwitches.'),
    ports: z.array(z.number().int().min(1)).min(1).describe('Port numbers to read the learned bindings of.'),
});

type Client = Pick<OmadaClient, 'getDhcpSnoopingBindings'>;

export function registerGetDhcpSnoopingBindingsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDhcpSnoopingBindings',
        {
            description:
                'Get the IP-MAC bindings DHCP snooping learned on chosen ports of a switch, usable as ARP detection bindings. Empty while snooping is off. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDhcpSnoopingBindings', async ({ switchMac, ports, siteId, customHeaders }) =>
            toToolResult(await client.getDhcpSnoopingBindings(dashMac(switchMac), ports, siteId, customHeaders))
        )
    );
}
