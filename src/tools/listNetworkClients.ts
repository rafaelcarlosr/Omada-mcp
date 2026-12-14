import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    searchKey: z.string().trim().min(1).optional().describe('Fuzzy match.'),
});

type Client = Pick<OmadaClient, 'listNetworkClients'>;

export function registerListNetworkClientsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkClients',
        {
            description: 'List the clients that can be chosen in network settings (MAC, name, type), one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkClients', async ({ page, pageSize, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listNetworkClients({ page, pageSize, searchKey }, siteId, customHeaders))
        )
    );
}
