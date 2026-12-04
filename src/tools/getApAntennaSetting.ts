import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApAntennaSetting'>;

export function registerGetApAntennaSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApAntennaSetting',
        {
            description:
                'Get the antenna mode of an access point (0 auto, 1 built-in, 2 omni, 3 custom per band with gain) and the omni antenna install state. APs without switchable antennas answer -44205 (seen on an EAP610).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApAntennaSetting', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.getApAntennaSetting(apMac, siteId, customHeaders))
        )
    );
}
