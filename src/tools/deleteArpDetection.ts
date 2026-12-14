import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { compactEntry, entrySpec } from './switchSecurityShared.js';

const inputSchema = siteInputSchema.extend({
    entryId: z.string().trim().min(1).describe('ARP detection entry ID from listArpDetections.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteArpDetection' | 'listArpDetections'>;

export function registerDeleteArpDetectionTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteArpDetection',
        {
            description:
                'Delete the ARP detection entry of a switch, with its bindings. 6.3 answers success for an unknown ID, so the entry is checked first. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteArpDetection',
            mutationSummary('delete-arp-detection', (args) => String(args.entryId)),
            async ({ entryId, siteId, customHeaders, dryRun }) => {
                const spec = entrySpec('ARP detection entry', () => client.listArpDetections(siteId, customHeaders));
                const result = await runDelete({ spec, id: entryId, dryRun, write: () => client.deleteArpDetection(entryId, siteId, customHeaders) });
                return typeof result.before === 'object' && result.before !== null
                    ? { ...result, before: compactEntry(result.before as Record<string, unknown>) }
                    : result;
            }
        )
    );
}
