import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({ switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).') });

type Client = Pick<OmadaClient, 'getSwitchStatistics'>;

export function registerGetSwitchStatisticsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchStatistics',
        {
            description:
                'Get the statistics view of a switch: each port with link state, speed, PoE, traffic totals and the device behind it, plus the uplink and the switch capabilities.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchStatistics', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchStatistics(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
