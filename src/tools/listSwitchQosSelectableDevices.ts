import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    ruleType: z.union([z.literal(0), z.literal(1), z.literal(2)]).describe('Rule type: 0 network, 1 port, 2 custom.'),
    networkId: z.string().trim().min(1).optional().describe('LAN network ID from listLanNetworks, to narrow network rules.'),
    macsOnly: z.boolean().default(false).describe('true returns only the MAC list (a single request) instead of the paged switch details.'),
});

type Client = Pick<OmadaClient, 'listSwitchQosSelectableDevices' | 'getSwitchQosSelectableDeviceMacs'>;

export function registerListSwitchQosSelectableDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchQosSelectableDevices',
        {
            description: 'List the switches a switch QoS rule of the given type can bind to (name, model, IP, stack flag), or only their MACs.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchQosSelectableDevices', async ({ ruleType, networkId, macsOnly, siteId, customHeaders }) =>
            toToolResult(
                macsOnly
                    ? await client.getSwitchQosSelectableDeviceMacs(ruleType, siteId, customHeaders, networkId)
                    : await client.listSwitchQosSelectableDevices(ruleType, siteId, customHeaders, networkId)
            )
        )
    );
}
