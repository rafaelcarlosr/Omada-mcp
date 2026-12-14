import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { toRecords } from './resourceMutationShared.js';
import { compactSwitch } from './switchSecurityShared.js';

type Client = Pick<OmadaClient, 'listArpDetectionSwitches'>;

export function registerListArpDetectionSwitchesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listArpDetectionSwitches',
        {
            description:
                'List the switches that support ARP detection, with their port numbers and names and the uplink/downlink ports the controller does not allow (unSelectedablePorts).',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listArpDetectionSwitches', async ({ siteId, customHeaders }) =>
            toToolResult(toRecords(await client.listArpDetectionSwitches(siteId, customHeaders)).map(compactSwitch))
        )
    );
}
