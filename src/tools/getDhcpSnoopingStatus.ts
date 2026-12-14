import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getDhcpSnoopingStatus'>;

export function registerGetDhcpSnoopingStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDhcpSnoopingStatus',
        {
            description: 'Get whether switch DHCP snooping is on for the site.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getDhcpSnoopingStatus', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getDhcpSnoopingStatus(siteId, customHeaders))
        )
    );
}
