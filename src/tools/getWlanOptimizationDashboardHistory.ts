import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    start: z.number().int().min(0).describe('Start of the window, epoch milliseconds.'),
    end: z.number().int().min(0).describe('End of the window, epoch milliseconds; at most 24 hours after start.'),
});

type Client = Pick<OmadaClient, 'getWlanOptimizationDashboardHistory'>;

export function registerGetWlanOptimizationDashboardHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getWlanOptimizationDashboardHistory',
        {
            description: 'Get the automatic WLAN optimization (RRM) dashboard history timeline. The window spans at most 24 hours.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getWlanOptimizationDashboardHistory', async ({ start, end, siteId, customHeaders }) =>
            toToolResult(await client.getWlanOptimizationDashboardHistory(start, end, siteId, customHeaders))
        )
    );
}
