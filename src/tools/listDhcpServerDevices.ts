import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
});

type Client = Pick<OmadaClient, 'listDhcpServerDevices'>;

export function registerListDhcpServerDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listDhcpServerDevices',
        {
            description:
                'List the devices that can serve DHCP for a network, with their DHCP capabilities (custom options, ranges, relay servers, VRF), one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listDhcpServerDevices', async ({ page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listDhcpServerDevices(page, pageSize, siteId, customHeaders))
        )
    );
}
