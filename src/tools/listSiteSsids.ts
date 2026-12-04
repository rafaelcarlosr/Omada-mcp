import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({ ...createPaginationSchema() });

type Client = Pick<OmadaClient, 'listSiteSsidsPage'>;

export function registerListSiteSsidsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSiteSsids',
        {
            description:
                'List the SSIDs of a site one page at a time (v2), without going through WLAN groups: ID, name, enabled, AP group choice, band, guest network, security, broadcast and VLAN.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSiteSsids', async ({ page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listSiteSsidsPage(page, pageSize, siteId, customHeaders))
        )
    );
}
