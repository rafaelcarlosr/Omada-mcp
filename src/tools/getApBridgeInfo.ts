import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApBridgeInfo'>;

export function registerGetApBridgeInfoTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApBridgeInfo',
        {
            description:
                'Get the point-to-point bridge group of a bridge AP: its main AP and client APs. Other APs answer -1001 "This ap is not bridge ap".',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApBridgeInfo', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.getApBridgeInfo(apMac, siteId, customHeaders))
        )
    );
}
