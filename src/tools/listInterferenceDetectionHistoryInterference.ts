import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Batch run id (historyId) from listInterferenceDetectionHistory.'),
});

type Client = Pick<OmadaClient, 'listInterferenceDetectionHistoryInterference'>;

export function registerListInterferenceDetectionHistoryInterferenceTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listInterferenceDetectionHistoryInterference',
        {
            description: 'List the non-Wi-Fi interference found by a batch interference detection run.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listInterferenceDetectionHistoryInterference', async ({ historyId, siteId, customHeaders }) =>
            toToolResult(await client.listInterferenceDetectionHistoryInterference(historyId, siteId, customHeaders))
        )
    );
}
