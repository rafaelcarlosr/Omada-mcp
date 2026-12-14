import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Batch run id (historyId) from listInterferenceDetectionHistory.'),
    apMac: deviceMacSchema.optional().describe('Only this access point. Omit for every AP of the run.'),
    radioId: z
        .union([z.literal(0), z.literal(1), z.literal(3)])
        .optional()
        .describe('Only one radio: 0 2.4 GHz, 1 5 GHz, 3 6 GHz.'),
});

type Client = Pick<OmadaClient, 'listInterferenceDetectionHistoryWifiInterference'>;

export function registerListInterferenceDetectionHistoryWifiInterferenceTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listInterferenceDetectionHistoryWifiInterference',
        {
            description:
                'List the neighbouring Wi-Fi networks a batch interference detection run found, for every AP or one, optionally on one radio.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listInterferenceDetectionHistoryWifiInterference', async ({ historyId, apMac, radioId, siteId, customHeaders }) =>
            toToolResult(await client.listInterferenceDetectionHistoryWifiInterference(historyId, { apMac, radioId }, siteId, customHeaders))
        )
    );
}
