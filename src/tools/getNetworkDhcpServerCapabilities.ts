import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID (getLanNetworkList).'),
});

type Client = Pick<OmadaClient, 'getNetworkDhcpServerCapabilities'>;

export function registerGetNetworkDhcpServerCapabilitiesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getNetworkDhcpServerCapabilities',
        {
            description: "Show whether a network's DHCP server can report its client table and server info.",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getNetworkDhcpServerCapabilities', async ({ networkId, siteId, customHeaders }) =>
            toToolResult(await client.getNetworkDhcpServerCapabilities(networkId, siteId, customHeaders))
        )
    );
}
