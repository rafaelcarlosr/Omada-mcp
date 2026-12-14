import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({ ...createPaginationSchema() });

type Client = Pick<OmadaClient, 'listSwitchProfiles'>;

export function registerListSwitchProfilesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchProfiles',
        {
            description:
                'List switch port profiles (v2) one page at a time: native, tagged and untagged networks, network tags mode, voice network, PoE, 802.1X, isolation, bandwidth, spanning tree and loopback settings, and type (0 All, 1 Disable, 2 custom).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchProfiles', async ({ page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listSwitchProfiles(page, pageSize, siteId, customHeaders))
        )
    );
}
