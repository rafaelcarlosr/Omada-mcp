import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID (getLanNetworkList).'),
    vlan: z.number().int().min(1).max(4094).describe('VLAN ID the network uses.'),
});

type Client = Pick<OmadaClient, 'listNetworkVlanDevices'>;

export function registerListNetworkVlanDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkVlanDevices',
        {
            description:
                "List the devices that carry a network's VLAN: managed ones with name, type and DHCP mode, others (seen through an uplink) by MAC only.",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkVlanDevices', async ({ networkId, vlan, siteId, customHeaders }) =>
            toToolResult(await client.listNetworkVlanDevices(networkId, vlan, siteId, customHeaders))
        )
    );
}
