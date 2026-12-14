import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getSite6gApExists'>;

export function registerGetSite6gApExistsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSite6gApExists',
        { description: 'Show whether the site has an AP with a 6 GHz radio.', inputSchema: siteInputSchema.shape },
        wrapToolHandler('getSite6gApExists', async ({ siteId, customHeaders }) => toToolResult(await client.getSite6gApExists(siteId, customHeaders)))
    );
}
