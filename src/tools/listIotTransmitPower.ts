import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    searchKey: z.string().trim().min(1).optional().describe('Fuzzy match on the device name.'),
});

type Client = Pick<OmadaClient, 'listIotTransmitPower'>;

export function registerListIotTransmitPowerTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listIotTransmitPower',
        {
            description: 'List the IoT-capable devices of the site with their broadcast transmit power, one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listIotTransmitPower', async ({ page, pageSize, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listIotTransmitPower({ page, pageSize, ...(searchKey ? { searchKey } : {}) }, siteId, customHeaders))
        )
    );
}
