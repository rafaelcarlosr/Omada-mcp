import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listCliModels'>;

export function registerListCliModelsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listCliModels',
        {
            description: 'List the switch models and versions a model CLI configuration can target.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listCliModels', async ({ siteId, customHeaders }) => toToolResult(await client.listCliModels(siteId, customHeaders)))
    );
}
