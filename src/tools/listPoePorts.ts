import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listPoePorts'>;

export function registerListPoePortsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listPoePorts',
        { description: 'List the PoE-capable devices of the site with their PoE port IDs.', inputSchema: siteInputSchema.shape },
        wrapToolHandler('listPoePorts', async ({ siteId, customHeaders }) => toToolResult(await client.listPoePorts(siteId, customHeaders)))
    );
}
