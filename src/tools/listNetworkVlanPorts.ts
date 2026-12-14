import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID (getLanNetworkList).'),
    vlan: z.number().int().min(1).max(4094).describe('VLAN ID the network uses.'),
    ...createPaginationSchema(),
});

type Client = Pick<OmadaClient, 'listNetworkVlanPorts'>;

export function registerListNetworkVlanPortsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkVlanPorts',
        {
            description:
                "List, per switch, the ports that carry a network's VLAN (native, tagged and untagged ports and LAGs) and the clients seen on them, one page at a time.",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkVlanPorts', async ({ networkId, vlan, page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listNetworkVlanPorts(networkId, vlan, page, pageSize, siteId, customHeaders))
        )
    );
}
