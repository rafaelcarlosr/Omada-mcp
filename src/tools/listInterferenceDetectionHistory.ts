import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema;

type Client = Pick<OmadaClient, 'listInterferenceDetectionHistory'>;

export function registerListInterferenceDetectionHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listInterferenceDetectionHistory',
        {
            description:
                'List the batch interference detection runs of the site: historyId, time (lastSeen, epoch ms), status, the checks enabled and the APs scanned.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listInterferenceDetectionHistory', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listInterferenceDetectionHistory(siteId, customHeaders))
        )
    );
}
