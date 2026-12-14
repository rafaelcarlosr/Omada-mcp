import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).describe('LAN network ID from listLanNetworks.'),
    vlan: z.number().int().min(1).max(4094).describe('VLAN of that network.'),
});

type Client = Pick<OmadaClient, 'listNetworkVlanSwitches'>;

export function registerListNetworkVlanSwitchesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listNetworkVlanSwitches',
        {
            description: 'List the switches that carry a network VLAN, with their port numbers and names (full port settings are left out).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listNetworkVlanSwitches', async ({ networkId, vlan, siteId, customHeaders }) =>
            toToolResult(
                toRecords(await client.listNetworkVlanSwitches(networkId, vlan, siteId, customHeaders)).map((record) => ({
                    ...record,
                    ports: toRecords(Array.isArray(record.ports) ? record.ports : []).map((port) => ({ port: port.port, name: port.name })),
                }))
            )
        )
    );
}
