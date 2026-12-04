import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID (getLanNetworkList).'),
    brief: z.boolean().default(false).describe('Only the delivery state, without the configuration being delivered.'),
});

type Client = Pick<OmadaClient, 'getNetworkBriefProcess' | 'getNetworkProcess'>;

export function registerGetNetworkProcessTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getNetworkProcess',
        {
            description:
                'Get how far the controller is in delivering a LAN network change to devices, with the configuration being delivered (brief:true for the state only; state 0 when nothing is in progress).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getNetworkProcess', async ({ networkId, brief, siteId, customHeaders }) => {
            if (brief) return toToolResult(await client.getNetworkBriefProcess(networkId, siteId, customHeaders));
            return toToolResult(await client.getNetworkProcess(networkId, siteId, customHeaders));
        })
    );
}
