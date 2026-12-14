import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getDeviceOnlineUpgradeResult'>;

export function registerGetDeviceOnlineUpgradeResultTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceOnlineUpgradeResult',
        {
            description: 'Get the result of the last online firmware upgrade of a device. 6.3 returns no result when no online upgrade has run.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceOnlineUpgradeResult', async ({ deviceMac, siteId, customHeaders }) =>
            toToolResult(await client.getDeviceOnlineUpgradeResult(dashMac(deviceMac), siteId, customHeaders))
        )
    );
}
