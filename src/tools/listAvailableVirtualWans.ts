import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listAvailableVirtualWans'>;

export function registerListAvailableVirtualWansTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listAvailableVirtualWans',
        { description: 'List the WAN ports a virtual WAN can be created on.', inputSchema: siteInputSchema.shape },
        wrapToolHandler('listAvailableVirtualWans', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listAvailableVirtualWans(siteId, customHeaders))
        )
    );
}
