import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyIds: z
        .array(z.string().trim().min(1))
        .min(1)
        .describe('Batch run ids (historyId) from listInterferenceDetectionHistory or startBatchInterferenceDetection.'),
});

type Client = Pick<OmadaClient, 'getBatchInterferenceDetectionStatus'>;

export function registerGetBatchInterferenceDetectionStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getBatchInterferenceDetectionStatus',
        {
            description: 'Get the status of batch interference detection runs by history id (status 1 while running).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getBatchInterferenceDetectionStatus', async ({ historyIds, siteId, customHeaders }) =>
            toToolResult(await client.getBatchInterferenceDetectionStatus(historyIds, siteId, customHeaders))
        )
    );
}
