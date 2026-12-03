import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApChannelLoad'>;

export function registerGetApChannelLoadTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApChannelLoad',
        {
            description: 'Get the channel utilization measured by the latest interference detection on one access point.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApChannelLoad', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.getApChannelLoad(apMac, siteId, customHeaders))
        )
    );
}
