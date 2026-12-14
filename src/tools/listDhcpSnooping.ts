import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { toRecords } from './resourceMutationShared.js';
import { compactEntry } from './switchSecurityShared.js';

type Client = Pick<OmadaClient, 'listDhcpSnooping'>;

export function registerListDhcpSnoopingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listDhcpSnooping',
        {
            description:
                'List the switch DHCP snooping entries (one per switch): the ports it applies to and the switch status, without the full port and LAG dump.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listDhcpSnooping', async ({ siteId, customHeaders }) =>
            toToolResult(toRecords(await client.listDhcpSnooping(siteId, customHeaders)).map(compactEntry))
        )
    );
}
