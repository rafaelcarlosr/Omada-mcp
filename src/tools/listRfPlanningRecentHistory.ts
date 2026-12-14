import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listRfPlanningRecentHistory'>;

export function registerListRfPlanningRecentHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listRfPlanningRecentHistory',
        {
            description:
                'List the last 20 WLAN optimization runs of the site with time, AP count, mode (1 manual, 2 adaptive), bands and the network quality index before and after.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listRfPlanningRecentHistory', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listRfPlanningRecentHistory(siteId, customHeaders))
        )
    );
}
