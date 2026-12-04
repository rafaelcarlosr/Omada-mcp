import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getIotAgingTime'>;

export function registerGetIotAgingTimeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getIotAgingTime',
        {
            description: 'Get how long an IoT device stays registered without reporting data: agingTime and format (0 seconds, 1 minutes, 2 hours).',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getIotAgingTime', async ({ siteId, customHeaders }) => toToolResult(await client.getIotAgingTime(siteId, customHeaders)))
    );
}
