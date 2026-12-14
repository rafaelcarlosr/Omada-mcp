import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    historyId: z.string().trim().min(1).describe('Batch run id (historyId) from listInterferenceDetectionHistory.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listInterferenceDetectionHistory' | 'deleteInterferenceDetectionHistory'>;

export function registerDeleteInterferenceDetectionHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteInterferenceDetectionHistory',
        {
            description:
                'Delete one batch interference detection run and its results. Runs are deleted one at a time by id; deleting all history at once is not offered. Defaults to a preview; set dryRun:false to delete and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteInterferenceDetectionHistory',
            mutationSummary('delete-interference-detection-history', (args) => String(args.historyId)),
            async ({ historyId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: {
                        label: 'interference detection run',
                        list: () => client.listInterferenceDetectionHistory(siteId, customHeaders),
                        idKeys: ['historyId'],
                        nameKey: null,
                    },
                    id: historyId,
                    dryRun,
                    write: () => client.deleteInterferenceDetectionHistory(historyId, siteId, customHeaders),
                })
        )
    );
}
