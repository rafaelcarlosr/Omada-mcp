import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMacs: z.array(deviceMacSchema).min(1).describe('Switch MACs.'),
});

type Client = Pick<OmadaClient, 'getSwitchesRpvstInstances'>;

export function registerGetSwitchesRpvstInstancesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchesRpvstInstances',
        {
            description: 'Get the Rapid PVST+ VLAN instances of several switches. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchesRpvstInstances', async ({ switchMacs, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchesRpvstInstances(switchMacs.map(dashMac), siteId, customHeaders))
        )
    );
}
