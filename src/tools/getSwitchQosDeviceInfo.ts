import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMacs: z.array(deviceMacSchema).min(1).max(100).describe('Switch MAC addresses from listDevices.'),
});

type Client = Pick<OmadaClient, 'getSwitchQosDeviceInfo'>;

export function registerGetSwitchQosDeviceInfoTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchQosDeviceInfo',
        {
            description:
                'Get brief info and the capability set (qosSupport, LAG limits, port counts and more) of chosen switches, as the QoS rule editor uses it. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchQosDeviceInfo', async ({ switchMacs, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchQosDeviceInfo(switchMacs.map(dashMac), siteId, customHeaders))
        )
    );
}
