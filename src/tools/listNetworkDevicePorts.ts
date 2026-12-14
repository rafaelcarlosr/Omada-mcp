import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { networkDevicePortsQuerySchema } from '../omadaClient/networkChecks.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).optional().describe('Existing LAN network ID when its VLAN would change; leave out for a new network.'),
    query: networkDevicePortsQuerySchema.describe('macs (devices), vlanType 0 with vlan, or vlanType 1 with vlans such as "200,300-302".'),
});

type Client = Pick<OmadaClient, 'listNewNetworkDevicePorts' | 'listNetworkChangeDevicePorts'>;

export function registerListNetworkDevicePortsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkDevicePorts',
        {
            description:
                'Show the port state of chosen devices for a network VLAN, before creating or changing the network: native network, network tags mode, downlink devices and whether each port can be edited. Nothing is changed.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkDevicePorts', async ({ networkId, query, siteId, customHeaders }) =>
            toToolResult(
                networkId
                    ? await client.listNetworkChangeDevicePorts(networkId, query, siteId, customHeaders)
                    : await client.listNewNetworkDevicePorts(query, siteId, customHeaders)
            )
        )
    );
}
