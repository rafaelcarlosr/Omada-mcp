import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Batch run id (historyId) from listInterferenceDetectionHistory.'),
});

type Client = Pick<OmadaClient, 'listInterferenceDetectionHistoryAps'>;

export function registerListInterferenceDetectionHistoryApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listInterferenceDetectionHistoryAps',
        {
            description:
                'List the access points of one batch interference detection run, with what each supports (Wi-Fi interference, non-Wi-Fi interference, channel utilization), its channels and whether it has results.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listInterferenceDetectionHistoryAps', async ({ historyId, siteId, customHeaders }) =>
            toToolResult(await client.listInterferenceDetectionHistoryAps(historyId, siteId, customHeaders))
        )
    );
}
