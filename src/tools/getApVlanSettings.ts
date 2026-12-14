import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'getApVlanSettings'>;

export function registerGetApVlanSettingsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getApVlanSettings',
        {
            description:
                'Get the management VLAN and VoIP VLAN of an access point (v2 route: mvlanSetting with mode 0 default or 1 custom LAN network, voipVlanSetting). getApVlanConfig returns only the older v1 management VLAN mode.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getApVlanSettings', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.getApVlanSettings(apMac, siteId, customHeaders))
        )
    );
}
