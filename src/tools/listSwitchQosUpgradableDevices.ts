import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'listSwitchQosUpgradableDevices'>;

export function registerListSwitchQosUpgradableDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchQosUpgradableDevices',
        {
            description: 'List switches that still run profile-based QoS and can move to QoS rules.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listSwitchQosUpgradableDevices', async ({ siteId, customHeaders }) =>
            toToolResult(await client.listSwitchQosUpgradableDevices(siteId, customHeaders))
        )
    );
}
