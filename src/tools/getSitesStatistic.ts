import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { customHeadersSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = z.object({
    siteIds: z.array(z.string().trim().min(1)).min(1).max(100).describe('Site IDs of this controller (up to 100).'),
    customHeaders: customHeadersSchema,
});

type Client = Pick<OmadaClient, 'getSitesStatistic'>;

export function registerGetSitesStatisticTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSitesStatistic',
        {
            description:
                'Get per-site counts for up to 100 sites: connected and disconnected wired, wireless and OLT devices, pre-configured devices, users and guests, health and pending upgrades. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSitesStatistic', async ({ siteIds, customHeaders }) =>
            toToolResult(await client.getSitesStatistic(siteIds, customHeaders))
        )
    );
}
