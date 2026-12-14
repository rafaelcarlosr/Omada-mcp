import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'checkDeviceMacType'>;

export function registerCheckDeviceMacTypeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'checkDeviceMacType',
        {
            description: 'Check whether a MAC belongs to a device in the site and its type (ap, switch, gateway…).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('checkDeviceMacType', async ({ deviceMac, siteId, customHeaders }) =>
            toToolResult(await client.checkDeviceMacType(dashMac(deviceMac), siteId, customHeaders))
        )
    );
}
