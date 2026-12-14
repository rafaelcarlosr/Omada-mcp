import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
    start: z.number().int().nonnegative().describe('Start, epoch seconds.'),
    end: z.number().int().nonnegative().describe('End, epoch seconds.'),
});

type Client = Pick<OmadaClient, 'getDeviceTimeline'>;

export function registerGetDeviceTimelineTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceTimeline',
        {
            description:
                'Get the online intervals of one device between start and end (epoch seconds). Each connection has start, end and duration; 6.3 returns them in seconds although the spec says milliseconds.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceTimeline', async ({ deviceMac, start, end, siteId, customHeaders }) =>
            toToolResult(await client.getDeviceTimeline(dashMac(deviceMac), { start, end }, siteId, customHeaders))
        )
    );
}
