import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    taskId: z.string().trim().min(1).describe('Task ID returned by startFirmwareCheck.'),
});

type Client = Pick<OmadaClient, 'getFirmwareCheckTask'>;

export function registerGetFirmwareCheckTaskTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getFirmwareCheckTask',
        {
            description:
                'Get the result of a latest-firmware check started with startFirmwareCheck: finished, and the AP, switch and gateway MACs that have newer firmware available.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getFirmwareCheckTask', async ({ taskId, siteId, customHeaders }) =>
            toToolResult(await client.getFirmwareCheckTask(taskId, siteId, customHeaders))
        )
    );
}
