import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getDisasterMode'>;

export function registerGetDisasterModeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDisasterMode',
        { description: 'Get the Japan disaster mode status of the site.', inputSchema: siteInputSchema.shape },
        wrapToolHandler('getDisasterMode', async ({ siteId, customHeaders }) => toToolResult(await client.getDisasterMode(siteId, customHeaders)))
    );
}
