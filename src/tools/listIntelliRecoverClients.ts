import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    eligible: z.boolean().optional().describe('true: the clients that can be monitored (with their PoE uplink) instead of the monitored ones.'),
});

type Client = Pick<OmadaClient, 'listMonitoredClients' | 'listEligibleMonitorClients'>;

export function registerListIntelliRecoverClientsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listIntelliRecoverClients',
        {
            description:
                'List the clients Intelli Recover monitors (status, recovery cycles, PoE uplink), or with eligible:true the clients that can be monitored, one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listIntelliRecoverClients', async ({ eligible, page, pageSize, siteId, customHeaders }) =>
            toToolResult(
                eligible
                    ? await client.listEligibleMonitorClients(page, pageSize, siteId, customHeaders)
                    : await client.listMonitoredClients(page, pageSize, siteId, customHeaders)
            )
        )
    );
}
