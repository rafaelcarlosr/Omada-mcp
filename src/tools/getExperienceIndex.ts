import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getExperienceIndex'>;

export function registerGetExperienceIndexTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getExperienceIndex',
        { description: 'Get the last wireless experience index scan of the site.', inputSchema: siteInputSchema.shape },
        wrapToolHandler('getExperienceIndex', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getExperienceIndex(siteId, customHeaders))
        )
    );
}
