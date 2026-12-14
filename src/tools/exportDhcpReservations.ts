import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    selectType: z
        .enum(['all', 'include', 'exclude'])
        .optional()
        .describe('Leave out for the full export. all, include (only macs) or exclude (all but macs) use the filtered export.'),
    macs: z.array(deviceMacSchema).optional().describe('Reservation MACs for include or exclude.'),
    netId: z.string().trim().min(1).optional().describe('Only this LAN network (filtered export).'),
    searchKey: z.string().trim().min(1).optional().describe('Fuzzy search (filtered export).'),
});

type Client = Pick<OmadaClient, 'exportDhcpReservations' | 'exportSelectedDhcpReservations'>;

export function registerExportDhcpReservationsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'exportDhcpReservations',
        {
            description:
                'Export DHCP reservations as CSV: every reservation (network, MAC, IP, status, IP-MAC binding export, description, client name), or with selectType a filtered export by MAC, network or search (network, MAC, IP, status, description, name and DHCP server).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('exportDhcpReservations', async ({ selectType, macs, netId, searchKey, siteId, customHeaders }) => {
            const filtered = selectType !== undefined || macs !== undefined || netId !== undefined || searchKey !== undefined;
            const csv = filtered
                ? await client.exportSelectedDhcpReservations(
                      {
                          selectType: selectType ?? 'all',
                          ...(macs ? { macs } : {}),
                          ...(netId ? { netId } : {}),
                          ...(searchKey ? { searchKey } : {}),
                      },
                      siteId,
                      customHeaders
                  )
                : await client.exportDhcpReservations(siteId, customHeaders);
            return toToolResult({ format: 'csv', content: csv });
        })
    );
}
