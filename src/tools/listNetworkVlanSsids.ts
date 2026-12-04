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

type Client = Pick<OmadaClient, 'listNetworkVlanSsids'>;

export function registerListNetworkVlanSsidsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkVlanSsids',
        {
            description: "List the SSIDs that use a network's VLAN, one page at a time.",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkVlanSsids', async ({ networkId, vlan, page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listNetworkVlanSsids(networkId, vlan, page, pageSize, siteId, customHeaders))
        )
    );
}
