import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    searchKey: z.string().trim().min(1).optional().describe('Part of a neighbor IP to filter by.'),
});

type Client = Pick<OmadaClient, 'listSwitchOspfNeighbors'>;

export function registerListSwitchOspfNeighborsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchOspfNeighbors',
        {
            description: 'Get the OSPF neighbor table of a switch. searchKey filters by neighbor IP. Empty on switches without OSPF.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchOspfNeighbors', async ({ switchMac, searchKey, siteId, customHeaders }) =>
            toToolResult(await client.listSwitchOspfNeighbors(dashMac(switchMac), siteId, customHeaders, searchKey))
        )
    );
}
