import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'countWlanGroups'>;

export function registerCountWlanGroupsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'countWlanGroups',
        {
            description: 'Count the WLAN groups of a site and report whether the site has reached its WLAN group limit.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('countWlanGroups', async ({ siteId, customHeaders }) => toToolResult(await client.countWlanGroups(siteId, customHeaders)))
    );
}
