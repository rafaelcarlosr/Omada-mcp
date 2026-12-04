import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({ switchMac: deviceMacSchema.describe('Switch MAC from listArpDetectionSwitches.') });

type Client = Pick<OmadaClient, 'getArpDetectionPortVlans'>;

export function registerGetArpDetectionPortVlansTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getArpDetectionPortVlans',
        {
            description:
                'Get the LAN networks and VLANs on each port and LAG of a switch, to choose a valid VLAN for an IP-MAC-port binding (the controller refuses others with -39828). Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getArpDetectionPortVlans', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.getArpDetectionPortVlans(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
