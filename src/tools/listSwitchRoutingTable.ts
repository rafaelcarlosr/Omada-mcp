import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    searchKey: z.string().trim().min(1).optional().describe('Part of a destination IP to filter by.'),
});

type Client = Pick<OmadaClient, 'listSwitchRoutingTable'>;

export function registerListSwitchRoutingTableTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchRoutingTable',
        {
            description: 'Get the routing table of a switch (destination, next hop, distance, metric). searchKey filters by destination IP.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchRoutingTable', async ({ switchMac, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listSwitchRoutingTable(dashMac(switchMac), siteId, customHeaders, searchKey))
        )
    );
}
