import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'listApWifiInterference'>;

export function registerListApWifiInterferenceTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listApWifiInterference',
        {
            description: 'List the neighbouring Wi-Fi networks found by the latest interference detection on one access point.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listApWifiInterference', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.listApWifiInterference(apMac, siteId, customHeaders))
        )
    );
}
