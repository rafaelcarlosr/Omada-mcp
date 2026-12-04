import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMacs: z.array(deviceMacSchema).min(1).describe('Switch MACs.'),
});

type Client = Pick<OmadaClient, 'getSwitchesCommonNetworks'>;

export function registerGetSwitchesCommonNetworksTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchesCommonNetworks',
        {
            description: 'Get the LAN networks present on every one of the given switches. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchesCommonNetworks', async ({ switchMacs, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchesCommonNetworks(switchMacs.map(dashMac), siteId, customHeaders))
        )
    );
}
