import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Batch run id (historyId) from listInterferenceDetectionHistory.'),
});

type Client = Pick<OmadaClient, 'exportInterferenceDetectionHistory'>;

export function registerExportInterferenceDetectionHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'exportInterferenceDetectionHistory',
        {
            description:
                'Export the neighbouring Wi-Fi networks a batch interference detection run found as CSV text (name/SSID, BSSID, channel, security, beacon, location, signal, last seen).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('exportInterferenceDetectionHistory', async ({ historyId, siteId, customHeaders }) =>
            toToolResult({ format: 'csv', csv: await client.exportInterferenceDetectionHistory(historyId, siteId, customHeaders) })
        )
    );
}
