import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({ wlanId: z.string().trim().min(1).describe('WLAN group ID (getWlanGroupList).') });

type Client = Pick<OmadaClient, 'getWlanGroup'>;

export function registerGetWlanGroupTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getWlanGroup',
        {
            description: 'Get one WLAN group by ID (v2): name, whether it is the primary group, and whether it was cloned.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getWlanGroup', async ({ wlanId, siteId, customHeaders }) =>
            toToolResult(await client.getWlanGroup(wlanId, siteId, customHeaders))
        )
    );
}
