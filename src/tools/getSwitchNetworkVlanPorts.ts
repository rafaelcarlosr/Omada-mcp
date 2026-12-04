import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    networkId: z.string().trim().min(1).describe('LAN network ID from listLanNetworks.'),
    vlan: z.number().int().min(1).max(4094).describe('VLAN of that network.'),
});

type Client = Pick<OmadaClient, 'getSwitchNetworkVlanPorts'>;

export function registerGetSwitchNetworkVlanPortsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchNetworkVlanPorts',
        {
            description: 'Get which ports and LAGs of a switch carry a network VLAN, as native, tagged or untagged.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchNetworkVlanPorts', async ({ switchMac, networkId, vlan, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchNetworkVlanPorts(dashMac(switchMac), networkId, vlan, siteId, customHeaders))
        )
    );
}
