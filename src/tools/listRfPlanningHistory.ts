import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listRfPlanningHistory'>;

export function registerListRfPlanningHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listRfPlanningHistory',
        {
            description:
                "List every WLAN optimization run of the site: its planningHistroyId (the controller's spelling), time, what it deployed, whether scanning and applying succeeded, the quality index before and after, which config is current (1 recommended, 2 previous) and the failure message.",
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listRfPlanningHistory', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listRfPlanningHistory(siteId, customHeaders))
        )
    );
}
