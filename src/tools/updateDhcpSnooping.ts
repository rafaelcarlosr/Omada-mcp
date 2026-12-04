import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, findRecord, mutationSummary, runUpdate, toRecords } from './resourceMutationShared.js';
import { entrySpec, portNumbers, refuseUnselectablePorts } from './switchSecurityShared.js';

const inputSchema = siteInputSchema.extend({
    entryId: z.string().trim().min(1).describe('DHCP snooping entry ID from listDhcpSnooping.'),
    ports: z.array(z.number().int().min(1)).min(1).describe('The complete new list of port numbers DHCP snooping applies to.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDhcpSnooping' | 'updateDhcpSnooping'>;

export function registerUpdateDhcpSnoopingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateDhcpSnooping',
        {
            description:
                'Replace the ports of a switch DHCP snooping entry. Uplink and downlink ports are refused before any request. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateDhcpSnooping',
            mutationSummary('update-dhcp-snooping', (args) => String(args.entryId)),
            async ({ entryId, ports, siteId, customHeaders, dryRun }) => {
                const entry = findRecord(toRecords(await client.listDhcpSnooping(siteId, customHeaders)), entryId);
                if (entry) refuseUnselectablePorts(entry, ports, 'DHCP snooping');
                return await runUpdate({
                    spec: entrySpec('DHCP snooping entry', () => client.listDhcpSnooping(siteId, customHeaders)),
                    id: entryId,
                    payload: { ports: portNumbers(ports.map((port) => ({ port }))) },
                    dryRun,
                    write: () => client.updateDhcpSnooping(entryId, { ports: ports.map((port) => ({ port })) }, siteId, customHeaders),
                });
            }
        )
    );
}
