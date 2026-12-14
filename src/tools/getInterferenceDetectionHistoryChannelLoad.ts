import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Batch run id (historyId) from listInterferenceDetectionHistory.'),
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getInterferenceDetectionHistoryChannelLoad'>;

export function registerGetInterferenceDetectionHistoryChannelLoadTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getInterferenceDetectionHistoryChannelLoad',
        {
            description: 'Get the channel utilization one access point measured in a batch interference detection run.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getInterferenceDetectionHistoryChannelLoad', async ({ historyId, apMac, siteId, customHeaders }) =>
            toToolResult(await client.getInterferenceDetectionHistoryChannelLoad(historyId, apMac, siteId, customHeaders))
        )
    );
}
