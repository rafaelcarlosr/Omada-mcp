import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listAllCertProfiles'>;

export function registerListAllCertProfilesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listAllCertProfiles',
        {
            description: 'List every certificate profile of a site in one unpaged call (for pickers); listCertProfiles gives the grid with filters.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listAllCertProfiles', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listAllCertProfiles(siteId, customHeaders))
        )
    );
}
