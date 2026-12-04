import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { compactEntry, entrySpec } from './switchSecurityShared.js';

const inputSchema = siteInputSchema.extend({
    entryId: z.string().trim().min(1).describe('DHCP snooping entry ID from listDhcpSnooping.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteDhcpSnooping' | 'listDhcpSnooping'>;

export function registerDeleteDhcpSnoopingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteDhcpSnooping',
        {
            description:
                'Delete the DHCP snooping entry of a switch; that switch no longer snoops DHCP. 6.3 answers success for an unknown ID, so the entry is checked first. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteDhcpSnooping',
            mutationSummary('delete-dhcp-snooping', (args) => String(args.entryId)),
            async ({ entryId, siteId, customHeaders, dryRun }) => {
                const spec = entrySpec('DHCP snooping entry', () => client.listDhcpSnooping(siteId, customHeaders));
                const result = await runDelete({ spec, id: entryId, dryRun, write: () => client.deleteDhcpSnooping(entryId, siteId, customHeaders) });
                return typeof result.before === 'object' && result.before !== null
                    ? { ...result, before: compactEntry(result.before as Record<string, unknown>) }
                    : result;
            }
        )
    );
}
