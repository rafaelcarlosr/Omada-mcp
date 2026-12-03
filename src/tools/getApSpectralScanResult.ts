import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
    times: z.number().int().min(0).describe('Sample counter of the running scan, as the controller UI polls it; 0 for the first poll.'),
});

type Client = Pick<OmadaClient, 'getApSpectralScanResult'>;

export function registerGetApSpectralScanResultTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApSpectralScanResult',
        {
            description:
                'Get the current results of an environment (spectral) scan on one access point, decoded from the compressed form the controller returns: RSSI range and frequency points per band, and scanStatus.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApSpectralScanResult', async ({ apMac, times, siteId, customHeaders }) =>
            toToolResult(await client.getApSpectralScanResult(apMac, times, siteId, customHeaders))
        )
    );
}
