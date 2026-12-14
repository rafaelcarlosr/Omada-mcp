import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID (getLanNetworkList).'),
    vlan: z.number().int().min(1).max(4094).describe('VLAN ID the network uses.'),
});

type Client = Pick<OmadaClient, 'getNetworkVlanDeviceSupportPorts'>;

export function registerGetNetworkVlanDeviceSupportPortsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getNetworkVlanDeviceSupportPorts',
        {
            description: "Show, per device, whether each port can carry a network's VLAN.",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getNetworkVlanDeviceSupportPorts', async ({ networkId, vlan, siteId, customHeaders }) =>
            toToolResult(await client.getNetworkVlanDeviceSupportPorts(networkId, vlan, siteId, customHeaders))
        )
    );
}
