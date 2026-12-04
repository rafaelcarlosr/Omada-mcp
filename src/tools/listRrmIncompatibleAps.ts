import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listRrmIncompatibleAps'>;

export function registerListRrmIncompatibleApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listRrmIncompatibleAps',
        {
            description: 'List the access points of the site that cannot take part in automatic WLAN optimization (RRM), with model and firmware.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listRrmIncompatibleAps', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listRrmIncompatibleAps(siteId, customHeaders))
        )
    );
}
