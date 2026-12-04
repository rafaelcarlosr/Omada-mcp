import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getWlanOptimizationStatus'>;

export function registerGetWlanOptimizationStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getWlanOptimizationStatus',
        {
            description: 'Get the automatic WLAN optimization (RRM) dashboard status of the site.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getWlanOptimizationStatus', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getWlanOptimizationStatus(siteId, customHeaders))
        )
    );
}
