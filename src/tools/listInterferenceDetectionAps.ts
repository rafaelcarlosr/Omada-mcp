import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema;

type Client = Pick<OmadaClient, 'listInterferenceDetectionAps'>;

export function registerListInterferenceDetectionApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listInterferenceDetectionAps',
        {
            description: 'List the access points of the site that can run interference detection, with their status and scanStatus.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listInterferenceDetectionAps', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listInterferenceDetectionAps(siteId, customHeaders))
        )
    );
}
