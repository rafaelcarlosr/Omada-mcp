import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listRfPlanningExcludedAps'>;

export function registerListRfPlanningExcludedApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listRfPlanningExcludedAps',
        {
            description:
                'List the access points excluded from WLAN optimization (RF planning); their channel, width and power are never changed by it.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listRfPlanningExcludedAps', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listRfPlanningExcludedAps(siteId, customHeaders))
        )
    );
}
