import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'listApInterference'>;

export function registerListApInterferenceTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listApInterference',
        {
            description: 'List the non-Wi-Fi interference found by the latest interference detection on one access point.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listApInterference', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.listApInterference(apMac, siteId, customHeaders))
        )
    );
}
