import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMacs: z.array(deviceMacSchema).min(1).describe('Switch MACs.'),
    start: z.number().int().nonnegative().describe('Start, epoch milliseconds.'),
    end: z.number().int().nonnegative().describe('End, epoch milliseconds.'),
});

type Client = Pick<OmadaClient, 'getSwitchesHealthTimeline'>;

export function registerGetSwitchesHealthTimelineTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchesHealthTimeline',
        {
            description: 'Get the health score timeline of several switches between start and end (epoch milliseconds).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchesHealthTimeline', async ({ switchMacs, start, end, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchesHealthTimeline(switchMacs.map(dashMac), start, end, siteId, customHeaders))
        )
    );
}
