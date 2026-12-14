import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getRfPlanningDeployHistory'>;

export function registerGetRfPlanningDeployHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getRfPlanningDeployHistory',
        {
            description:
                'Tell whether WLAN optimization has ever been deployed in the site (firstDeploy true means never; a first run is always a global optimization).',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getRfPlanningDeployHistory', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getRfPlanningDeployHistory(siteId, customHeaders))
        )
    );
}
