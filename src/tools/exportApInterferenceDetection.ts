import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'exportApInterferenceDetection'>;

export function registerExportApInterferenceDetectionTool(server: McpServer, client: Client): void {
    server.registerTool(
        'exportApInterferenceDetection',
        {
            description:
                'Export the neighbouring Wi-Fi networks the latest interference detection on one access point found as CSV text. errorCode -39378 means the AP has no detection results yet.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('exportApInterferenceDetection', async ({ apMac, siteId, customHeaders }) =>
            toToolResult({ format: 'csv', csv: await client.exportApInterferenceDetection(apMac, siteId, customHeaders) })
        )
    );
}
