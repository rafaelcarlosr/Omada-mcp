import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    networkIds: z.array(z.string().trim().min(1)).min(1).describe('LAN network IDs.'),
    ...createPaginationSchema(),
    searchKey: z.string().trim().min(1).optional(),
});

type Client = Pick<OmadaClient, 'listNetworkSwitches'>;

export function registerListNetworkSwitchesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkSwitches',
        {
            description: 'List the switches that carry the given LAN networks (MAC, name, model), one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkSwitches', async ({ networkIds, page, pageSize, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listNetworkSwitches({ networkIds, page, pageSize, ...(searchKey ? { searchKey } : {}) }, siteId, customHeaders))
        )
    );
}
