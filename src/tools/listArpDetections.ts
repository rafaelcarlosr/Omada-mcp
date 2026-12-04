import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { toRecords } from './resourceMutationShared.js';
import { compactEntry } from './switchSecurityShared.js';

type Client = Pick<OmadaClient, 'listArpDetections'>;

export function registerListArpDetectionsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listArpDetections',
        {
            description:
                'List the switch ARP detection entries (one per switch): the ports it applies to and the switch status, without the full port and LAG dump.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('listArpDetections', async ({ siteId, customHeaders }) =>
            toToolResult(toRecords(await client.listArpDetections(siteId, customHeaders)).map(compactEntry))
        )
    );
}
