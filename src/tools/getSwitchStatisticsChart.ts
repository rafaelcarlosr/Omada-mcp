import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    start: z.number().int().nonnegative().describe('Start, epoch seconds.'),
    end: z.number().int().nonnegative().describe('End, epoch seconds.'),
    attrs: z.array(z.string().trim().min(1)).min(1).describe('Attributes, such as cpu, mem, tx and rx.'),
    ports: z.array(z.number().int().min(1)).optional().describe('Ports to chart.'),
});

type Client = Pick<OmadaClient, 'getSwitchStatisticsChart'>;

export function registerGetSwitchStatisticsChartTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchStatisticsChart',
        {
            description:
                'Get 5-minute samples of a switch (CPU, memory and, per chosen port, bytes, rates, packets, broadcast/multicast, drops and errors) with per-port totals, between start and end (epoch seconds). Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchStatisticsChart', async ({ switchMac, start, end, attrs, ports, siteId, customHeaders }) =>
            toToolResult(
                await client.getSwitchStatisticsChart(dashMac(switchMac), { start, end, attrs, ...(ports ? { ports } : {}) }, siteId, customHeaders)
            )
        )
    );
}
