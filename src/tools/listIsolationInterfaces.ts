import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { OmadaClient } from '../omadaClient/index.js';
import { isolationFilterSchema } from '../omadaClient/lanNetworkViews.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    isolationFilter: isolationFilterSchema.optional().describe('0 networks without isolation, 1 isolated networks, 2 all.'),
    searchKey: z.string().trim().min(1).optional().describe('Fuzzy match on name.'),
});

type Client = Pick<OmadaClient, 'listIsolationInterfaces'>;

export function registerListIsolationInterfacesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listIsolationInterfaces',
        {
            description: 'List LAN network interfaces (name, ID, VLAN) with whether each is isolated, for network isolation settings.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listIsolationInterfaces', async ({ isolationFilter, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listIsolationInterfaces(isolationFilter, searchKey, siteId, customHeaders))
        )
    );
}
