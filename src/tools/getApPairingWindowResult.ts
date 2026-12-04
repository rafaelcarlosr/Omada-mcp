import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApPairingWindowResult'>;

export function registerGetApPairingWindowResultTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApPairingWindowResult',
        {
            description:
                'Get the pairing window of a bridge AP opened with startApPairingWindow: status, countdown and the client APs found (MAC, status, RSSI, model). APs that are not bridge APs answer -1001.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApPairingWindowResult', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.getApPairingWindowResult(apMac, siteId, customHeaders))
        )
    );
}
