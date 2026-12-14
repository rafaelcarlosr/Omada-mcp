import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getSwitchRpvstInstances'>;

export function registerGetSwitchRpvstInstancesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchRpvstInstances',
        {
            description: 'Get the Rapid PVST+ instances of a switch (VLAN, priority, enabled).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchRpvstInstances', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchRpvstInstances(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
