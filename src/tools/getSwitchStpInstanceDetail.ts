import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    stp: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).describe('0 off, 1 STP, 2 RSTP, 3 MSTP, 4 RPVST.'),
    id: z.number().int().min(0).optional().describe('MSTP instance ID.'),
    vlan: z.number().int().min(1).max(4094).optional().describe('RPVST VLAN.'),
});

type Client = Pick<OmadaClient, 'getSwitchStpInstanceDetail'>;

export function registerGetSwitchStpInstanceDetailTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchStpInstanceDetail',
        {
            description:
                'Get one spanning tree instance of a switch: stp 1 STP or 2 RSTP, 3 MSTP with the instance id, 4 RPVST with the vlan. Read-only, although the route is a POST.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchStpInstanceDetail', async ({ switchMac, stp, id, vlan, siteId, customHeaders }) =>
            toToolResult(
                await client.getSwitchStpInstanceDetail(
                    dashMac(switchMac),
                    { stp, ...(id === undefined ? {} : { id }), ...(vlan === undefined ? {} : { vlan }) },
                    siteId,
                    customHeaders
                )
            )
        )
    );
}
