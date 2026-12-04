import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
});

type Client = Pick<OmadaClient, 'listLanNetworksV3'>;

export function registerGetLanNetworkListV3Tool(server: McpServer, client: Client): void {
    server.registerTool(
        'getLanNetworkListV3',
        {
            description:
                'List LAN networks with their full settings (subnet, DHCP, snooping, guards, isolation) from the v3 route, one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getLanNetworkListV3', async ({ page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listLanNetworksV3(page, pageSize, siteId, customHeaders))
        )
    );
}
