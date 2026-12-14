import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    searchKey: z.string().trim().min(1).optional().describe('Fuzzy match on name.'),
});

type Client = Pick<OmadaClient, 'listVlanPurposeNetworks'>;

export function registerListVlanPurposeNetworksTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listVlanPurposeNetworks',
        {
            description: 'List networks whose purpose is VLAN only (no gateway interface), one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listVlanPurposeNetworks', async ({ page, pageSize, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listVlanPurposeNetworks({ page, pageSize, searchKey }, siteId, customHeaders))
        )
    );
}
