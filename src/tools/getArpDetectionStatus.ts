import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getArpDetectionStatus'>;

export function registerGetArpDetectionStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getArpDetectionStatus',
        {
            description:
                'Get whether switch ARP detection is on for the site (arpDetectEnable) and whether DHCP snooping fills its binding table (snoopForEntryEnable).',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getArpDetectionStatus', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getArpDetectionStatus(siteId, customHeaders))
        )
    );
}
