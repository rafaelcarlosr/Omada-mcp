import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getSwitchQosDscpMapping'>;

export function registerGetSwitchQosDscpMappingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchQosDscpMapping',
        {
            description: 'Get the switch QoS queue-to-DSCP map: for each queue 0-7, the DSCP values (0-63) that land in it.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getSwitchQosDscpMapping', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getSwitchQosDscpMapping(siteId, customHeaders))
        )
    );
}
