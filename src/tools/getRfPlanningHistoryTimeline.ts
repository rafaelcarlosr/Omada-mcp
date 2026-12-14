import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    start: z.number().int().min(0).describe('Start of the window, epoch milliseconds.'),
    end: z.number().int().min(0).describe('End of the window, epoch milliseconds.'),
    type: z.union([z.literal(0), z.literal(1)]).describe('0 counts per hour, 1 counts per day.'),
});

type Client = Pick<OmadaClient, 'getRfPlanningHistoryTimeline'>;

export function registerGetRfPlanningHistoryTimelineTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getRfPlanningHistoryTimeline',
        {
            description: 'Count WLAN optimization runs (manual and adaptive) per hour (type 0) or per day (type 1) between start and end.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getRfPlanningHistoryTimeline', async ({ start, end, type, siteId, customHeaders }) =>
            toToolResult(await client.getRfPlanningHistoryTimeline(start, end, type, siteId, customHeaders))
        )
    );
}
