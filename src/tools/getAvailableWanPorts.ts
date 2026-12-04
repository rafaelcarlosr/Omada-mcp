import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { wanPortFunctionSchema } from '../omadaClient/siteStatus.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    function: wanPortFunctionSchema.describe(
        'Feature: 0 ACL, 1 QoS, 2 IP-MAC binding, 3 IGMP proxy, 4 virtual WAN, 5 port forwarding, 6 one-to-one NAT, 7 bandwidth control, 8 static routing, 9 policy routing, 10 VPN, 11 SSL VPN, 12 DDNS, 13 UPnP, 14 MLD, 15 LAN.'
    ),
});

type Client = Pick<OmadaClient, 'getAvailableWanPorts'>;

export function registerGetAvailableWanPortsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getAvailableWanPorts',
        {
            description: 'List the WAN ports a gateway feature can use, and whether the WAN settings override is on.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getAvailableWanPorts', async (args) =>
            toToolResult(await client.getAvailableWanPorts(args.function, args.siteId, args.customHeaders))
        )
    );
}
