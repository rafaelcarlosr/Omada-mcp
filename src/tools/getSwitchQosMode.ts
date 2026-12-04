import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getSwitchQosMode'>;

export function registerGetSwitchQosModeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchQosMode',
        {
            description:
                'Get the site switch QoS mode: qosMode 0 is the old QoS-profile mode, 1 the QoS-rule mode; completed 0 means the move to rules is still in preview.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getSwitchQosMode', async ({ siteId, customHeaders }) => toToolResult(await client.getSwitchQosMode(siteId, customHeaders)))
    );
}
