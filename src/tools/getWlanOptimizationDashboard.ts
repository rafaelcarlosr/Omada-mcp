import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    start: z.number().int().min(0).describe('Start of the window, epoch milliseconds.'),
    end: z.number().int().min(0).describe('End of the window, epoch milliseconds; at most 24 hours after start.'),
});

type Client = Pick<OmadaClient, 'getWlanOptimizationDashboard'>;

export function registerGetWlanOptimizationDashboardTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getWlanOptimizationDashboard',
        {
            description:
                'Get the automatic WLAN optimization (RRM) dashboard per band: co-channel interference and AP density trends, and the APs with no data and why. The window spans at most 24 hours.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getWlanOptimizationDashboard', async ({ start, end, siteId, customHeaders }) =>
            toToolResult(await client.getWlanOptimizationDashboard(start, end, siteId, customHeaders))
        )
    );
}
