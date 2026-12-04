import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'listSwitchStaticRoutes'>;

export function registerListSwitchStaticRoutesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchStaticRoutes',
        {
            description: 'List the static routes of a switch (destinations, next hop, distance, status).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchStaticRoutes', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.listSwitchStaticRoutes(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
