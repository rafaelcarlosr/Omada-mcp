import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getSwitchSdmUsage'>;

export function registerGetSwitchSdmUsageTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchSdmUsage',
        {
            description: 'Get how many hardware table entries a switch uses per SDM category.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchSdmUsage', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchSdmUsage(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
