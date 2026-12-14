import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema;

type Client = Pick<OmadaClient, 'getInterferenceDetectionUnsupportedAps'>;

export function registerGetInterferenceDetectionUnsupportedApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getInterferenceDetectionUnsupportedAps',
        {
            description: 'Get the MACs of access points in the site that cannot run interference detection.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getInterferenceDetectionUnsupportedAps', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getInterferenceDetectionUnsupportedAps(siteId, customHeaders))
        )
    );
}
