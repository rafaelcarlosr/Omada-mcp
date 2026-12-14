import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'listSwitchVrfs'>;

export function registerListSwitchVrfsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchVrfs',
        {
            description: 'List the VRFs of a switch. Switches without VRF support are refused by the controller (-1001).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchVrfs', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.listSwitchVrfs(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
