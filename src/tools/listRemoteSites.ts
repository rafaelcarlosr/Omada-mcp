import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listRemoteSites'>;

export function registerListRemoteSitesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listRemoteSites',
        { description: 'List the remote sites a site-to-site VPN of this site can reach.', inputSchema: siteInputSchema.shape },
        wrapToolHandler('listRemoteSites', async ({ siteId, customHeaders }) => toToolResult(await client.listRemoteSites(siteId, customHeaders)))
    );
}
