import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getDeviceRememberConfig'>;

export function registerGetDeviceRememberConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceRememberConfig',
        {
            description: "Get a device's remember setting: 0 off, 1 on, 2 follow the site setting (getSiteRememberSetting).",
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceRememberConfig', async ({ deviceMac, siteId, customHeaders }) =>
            toToolResult(await client.getDeviceRememberConfig(dashMac(deviceMac), siteId, customHeaders))
        )
    );
}
