import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getDeviceAdoptResult'>;

export function registerGetDeviceAdoptResultTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceAdoptResult',
        {
            description:
                'Get the result of the last adoption of a device: adoptErrorCode 0 and adoptFailedType -1 mean it was adopted without errors.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceAdoptResult', async ({ deviceMac, siteId, customHeaders }) =>
            toToolResult(await client.getDeviceAdoptResult(dashMac(deviceMac), siteId, customHeaders))
        )
    );
}
