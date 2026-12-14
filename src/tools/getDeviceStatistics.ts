import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { statDeviceTypeSchema } from '../omadaClient/deviceStats.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
    deviceType: statDeviceTypeSchema.describe('ap, gateway, switch or olt.'),
    granularity: z.enum(['5min', 'hourly', 'daily']).describe('Sample interval.'),
    start: z.number().int().nonnegative().describe('Start, epoch seconds.'),
    end: z.number().int().nonnegative().describe('End, epoch seconds.'),
    attrs: z
        .array(z.string().trim().min(1))
        .min(1)
        .describe(
            'Attributes to return; others come back as 0 or are left out. Seen on 6.3: cpu and mem for every type; tx and rx (with per-port counters) for switches; inter2g/rxUtil2g/txUtil2g and the 5g, 5g2 and 6g variants for APs.'
        ),
    ports: z.array(z.number().int().min(1)).optional().describe('Switch ports to return.'),
});

type Client = Pick<OmadaClient, 'getDeviceStats5Min' | 'getDeviceStatsDaily' | 'getDeviceStatsHourly'>;

export function registerGetDeviceStatisticsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceStatistics',
        {
            description:
                'Get statistics samples (CPU, memory, traffic, radio utilisation) of one AP, gateway, switch or OLT at 5-minute, hourly or daily granularity between start and end (epoch seconds).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceStatistics', async ({ deviceMac, deviceType, granularity, start, end, attrs, ports, siteId, customHeaders }) => {
            const query = { start, end, attrs, ...(ports ? { ports } : {}) };
            const mac = dashMac(deviceMac);
            if (granularity === 'hourly') return toToolResult(await client.getDeviceStatsHourly(mac, deviceType, query, siteId, customHeaders));
            if (granularity === 'daily') return toToolResult(await client.getDeviceStatsDaily(mac, deviceType, query, siteId, customHeaders));
            return toToolResult(await client.getDeviceStats5Min(mac, deviceType, query, siteId, customHeaders));
        })
    );
}
