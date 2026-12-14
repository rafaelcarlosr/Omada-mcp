import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z.array(deviceMacSchema).min(1).max(100).describe('MAC addresses of the access points from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApsChannelInfo'>;

export function registerGetApsChannelInfoTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApsChannelInfo',
        {
            description:
                'Get the channels each radio of the listed APs may use under the site country: frequency, channel number, DFS flag, maximum transmit power and allowed widths. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApsChannelInfo', async ({ apMacs, siteId, customHeaders }) =>
            toToolResult(await client.getApsChannelInfo(apMacs.map(dashMac), siteId, customHeaders))
        )
    );
}
