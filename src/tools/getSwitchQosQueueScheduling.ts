import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getSwitchQosQueueScheduling'>;

export function registerGetSwitchQosQueueSchedulingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchQosQueueScheduling',
        {
            description: 'Get the switch QoS queue scheduler: the scheduling type and weight of each queue 0-7.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getSwitchQosQueueScheduling', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getSwitchQosQueueScheduling(siteId, customHeaders))
        )
    );
}
