import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    searchKey: z.string().trim().min(1).optional().describe('Fuzzy match on the WLAN group name.'),
});

type Client = Pick<OmadaClient, 'listWlanGroupsPage'>;

export function registerListWlanGroupsPagedTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listWlanGroupsPaged',
        {
            description:
                'List WLAN groups one page at a time (v2), with a name search, plus the site limits on SSIDs per band (maxSsids2G, maxSsids5G, maxSsids6G, maxSsidsMlo).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listWlanGroupsPaged', async ({ page, pageSize, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listWlanGroupsPage({ page, pageSize, ...(searchKey ? { searchKey } : {}) }, siteId, customHeaders))
        )
    );
}
