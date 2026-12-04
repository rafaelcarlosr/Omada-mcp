import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID (getLanNetworkList).'),
});

type Client = Pick<OmadaClient, 'getNetworkDhcpServerInfo'>;

export function registerGetNetworkDhcpServerInfoTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getNetworkDhcpServerInfo',
        {
            description:
                "Get the address pool of a network's DHCP server and how many addresses are free (empty when the server cannot report it; see getNetworkDhcpServerCapabilities).",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getNetworkDhcpServerInfo', async ({ networkId, siteId, customHeaders }) =>
            toToolResult(await client.getNetworkDhcpServerInfo(networkId, siteId, customHeaders))
        )
    );
}
