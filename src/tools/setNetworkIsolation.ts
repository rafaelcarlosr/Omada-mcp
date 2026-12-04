import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, findRecord, mutationSummary, type RecordLike, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    networkIds: z.array(z.string().trim().min(1)).min(1).describe('LAN network IDs (listIsolationInterfaces).'),
    isolation: z.boolean().describe('true isolates the networks from each other, false lifts it.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'setNetworkIsolation' | 'listIsolationInterfaces'>;

export function registerSetNetworkIsolationTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setNetworkIsolation',
        {
            description:
                'Isolate LAN networks from the other networks, or lift the isolation, for several networks at once. Isolation cuts routed traffic between them. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setNetworkIsolation',
            mutationSummary('set-network-isolation', (args) => (args.networkIds as string[]).join(', ')),
            async ({ networkIds, isolation, siteId, customHeaders, dryRun }) => {
                const ids = [...new Set(networkIds)];
                const read = async (): Promise<RecordLike> => {
                    const rows = toRecords(await client.listIsolationInterfaces(undefined, undefined, siteId, customHeaders));
                    return Object.fromEntries(ids.map((id) => [id, findRecord(rows, id, ['id'])?.isolation]));
                };
                const before = await read();
                const missing = ids.filter((id) => before[id] === undefined);
                if (missing.length) throw new Error(`No isolatable network ${missing.join(', ')} in this site. No request was sent.`);
                const requested = Object.fromEntries(ids.map((id) => [id, isolation]));
                if (dryRun) return { accepted: true, dryRun: true, before, planned: requested };
                return await applyAndVerify({
                    label: 'network isolation',
                    action: 'update',
                    write: () => client.setNetworkIsolation(ids, isolation, siteId, customHeaders),
                    read,
                    requested,
                });
            }
        )
    );
}
