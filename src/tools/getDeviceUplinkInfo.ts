import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMacs: z.array(deviceMacSchema).min(1).describe('Device MACs (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getDeviceUplinkInfo'>;

export function registerGetDeviceUplinkInfoTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceUplinkInfo',
        {
            description:
                'Get the uplink of each chosen device: the upstream device MAC and name, its port, link speed and duplex. Devices with no managed upstream (such as a switch uplinked to an unmanaged network) return only their MAC.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceUplinkInfo', async ({ deviceMacs, siteId, customHeaders }) =>
            toToolResult(await client.getDeviceUplinkInfo(deviceMacs.map(dashMac), siteId, customHeaders))
        )
    );
}
