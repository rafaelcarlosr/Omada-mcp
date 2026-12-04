import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getSwitchSupport'>;

export function registerGetSwitchSupportTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchSupport',
        { description: 'Show whether the site has L2 switches (supportL2) and enterprise switches (supportES).', inputSchema: siteInputSchema.shape },
        wrapToolHandler('getSwitchSupport', async ({ siteId, customHeaders }) => toToolResult(await client.getSwitchSupport(siteId, customHeaders)))
    );
}
