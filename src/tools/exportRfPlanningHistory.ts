import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    start: z.number().int().min(0).describe('Start of the window, epoch milliseconds.'),
    end: z.number().int().min(0).describe('End of the window, epoch milliseconds.'),
    historyIds: z
        .array(z.string().trim().min(1))
        .min(1)
        .optional()
        .describe('Only these runs (planningHistroyId); every run in the window when omitted.'),
});

type Client = Pick<OmadaClient, 'exportRfPlanningHistory'>;

export function registerExportRfPlanningHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'exportRfPlanningHistory',
        {
            description:
                'Export WLAN optimization runs as CSV text, one file per run: time, AP count, duration, mode, result and quality index, then per AP the original and recommended band, channel, width and power of each radio.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('exportRfPlanningHistory', async ({ start, end, historyIds, siteId, customHeaders }) =>
            toToolResult({ format: 'csv', files: await client.exportRfPlanningHistory({ start, end, historyIds }, siteId, customHeaders) })
        )
    );
}
