import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
    eligible: z.boolean().optional().describe('true: the devices that can be monitored (with their PoE uplink) instead of the monitored ones.'),
});

type Client = Pick<OmadaClient, 'listMonitoredDevices' | 'listEligibleMonitorDevices'>;

export function registerListIntelliRecoverDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listIntelliRecoverDevices',
        {
            description:
                'List the devices Intelli Recover monitors (status, recovery cycles, PoE uplink), or with eligible:true the devices that can be monitored, one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listIntelliRecoverDevices', async ({ eligible, page, pageSize, siteId, customHeaders }) =>
            toToolResult(
                eligible
                    ? await client.listEligibleMonitorDevices(page, pageSize, siteId, customHeaders)
                    : await client.listMonitoredDevices(page, pageSize, siteId, customHeaders)
            )
        )
    );
}
