import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    start: z.number().int().min(0).describe('Start of the window, epoch milliseconds.'),
    end: z.number().int().min(0).describe('End of the window, epoch milliseconds.'),
});

type Client = Pick<OmadaClient, 'listRfPlanningHistoryByTime'>;

export function registerListRfPlanningHistoryByTimeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listRfPlanningHistoryByTime',
        {
            description: 'List the WLAN optimization runs between start and end, with the same fields as listRfPlanningHistory.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listRfPlanningHistoryByTime', async ({ start, end, siteId, customHeaders }) =>
            toToolResult(await client.listRfPlanningHistoryByTime(start, end, siteId, customHeaders))
        )
    );
}
