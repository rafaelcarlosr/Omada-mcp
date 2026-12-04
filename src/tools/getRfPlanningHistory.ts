import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Run id (planningHistroyId) from listRfPlanningHistory.'),
});

type Client = Pick<OmadaClient, 'getRfPlanningHistory'>;

export function registerGetRfPlanningHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getRfPlanningHistory',
        {
            description:
                'Get one WLAN optimization run: per AP the original and recommended channel, width, power and band of each radio, whether optimization succeeded, and which config is current (1 recommended, 2 previous).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getRfPlanningHistory', async ({ historyId, siteId, customHeaders }) =>
            toToolResult(await client.getRfPlanningHistory(historyId, siteId, customHeaders))
        )
    );
}
