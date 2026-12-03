import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApSpectralScanHistory'>;

export function registerGetApSpectralScanHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApSpectralScanHistory',
        {
            description:
                'Get the last stored environment (spectral) scan of one access point, decoded from the compressed form the controller returns: RSSI range and frequency points per band, and scanStatus.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApSpectralScanHistory', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.getApSpectralScanHistory(apMac, siteId, customHeaders))
        )
    );
}
