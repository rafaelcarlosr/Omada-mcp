import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMacs: z.array(deviceMacSchema).min(1).describe('Device MACs (AA-BB-CC-DD-EE-FF).'),
    global: z.boolean().default(false).describe('Count incidents across every site (controller-wide) instead of one site; siteId is then ignored.'),
});

type Client = Pick<OmadaClient, 'getGlobalDeviceIncidentCounts' | 'getSiteDeviceIncidentCounts'>;

export function registerGetDeviceIncidentCountsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getDeviceIncidentCounts',
        {
            description: 'Get the number of open incidents of each chosen device, in one site or (global:true) across the controller.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getDeviceIncidentCounts', async ({ deviceMacs, global, siteId, customHeaders }) => {
            const macs = deviceMacs.map(dashMac);
            if (global) return toToolResult(await client.getGlobalDeviceIncidentCounts(macs, customHeaders));
            return toToolResult(await client.getSiteDeviceIncidentCounts(macs, siteId, customHeaders));
        })
    );
}
