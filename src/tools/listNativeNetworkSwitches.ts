import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    selectType: z.enum(['all', 'include', 'exclude']).optional().describe('all networks, only ids, or all but ids.'),
    ids: z.array(z.string().trim().min(1)).optional().describe('VLAN and interface network IDs.'),
});

type Client = Pick<OmadaClient, 'listNativeNetworkSwitches'>;

export function registerListNativeNetworkSwitchesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNativeNetworkSwitches',
        {
            description: 'List the switches whose port profiles use the given networks as native network, one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNativeNetworkSwitches', async ({ page, pageSize, selectType, ids, siteId, customHeaders }) =>
            toToolResult(
                await client.listNativeNetworkSwitches(
                    { page, pageSize, ...(selectType ? { selectType } : {}), ...(ids ? { ids } : {}) },
                    siteId,
                    customHeaders
                )
            )
        )
    );
}
