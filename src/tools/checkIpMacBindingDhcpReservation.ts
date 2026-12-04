import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { OmadaApiError } from '../omadaClient/request.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    mac: deviceMacSchema.describe('MAC of the IP-MAC binding.'),
    ip: z.string().ip({ version: 'v4' }).describe('IP of the IP-MAC binding.'),
    interfaceId: z.string().trim().min(1).describe('LAN network ID (or WAN port ID) of the binding.'),
    imbId: z.string().trim().min(1).optional().describe('ID of an existing IP-MAC binding being checked.'),
});

type Client = Pick<OmadaClient, 'checkIpMacBindingDhcpReservation'>;

export function registerCheckIpMacBindingDhcpReservationTool(server: McpServer, client: Client): void {
    server.registerTool(
        'checkIpMacBindingDhcpReservation',
        {
            description:
                'Check whether an IP-MAC binding can be exported to a DHCP reservation, i.e. whether its MAC or IP conflicts with an existing reservation. Nothing is changed.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('checkIpMacBindingDhcpReservation', async ({ mac, ip, interfaceId, imbId, siteId, customHeaders }) => {
            try {
                await client.checkIpMacBindingDhcpReservation({ mac, ip, interfaceId, ...(imbId ? { imbId } : {}) }, siteId, customHeaders);
                return toToolResult({ conflict: false });
            } catch (error) {
                if (error instanceof OmadaApiError) return toToolResult({ conflict: true, errorCode: error.errorCode, message: error.message });
                throw error;
            }
        })
    );
}
