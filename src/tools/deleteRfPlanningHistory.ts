import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, pick, recordId, toRecords } from './resourceMutationShared.js';

const ID_KEYS = ['planningHistroyId', 'planningHistoryId', 'id'];

const inputSchema = siteInputSchema.extend({
    historyIds: z
        .array(z.string().trim().min(1))
        .min(1)
        .describe('Run ids (planningHistroyId) from listRfPlanningHistory. Only these runs are deleted.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listRfPlanningHistory' | 'deleteRfPlanningHistory' | 'deleteRfPlanningHistories'>;

export function registerDeleteRfPlanningHistoryTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteRfPlanningHistory',
        {
            description:
                'Delete WLAN optimization runs from the history by id (the controller options to delete every run, or all but some, are not offered). Deleting a run does not change any AP. Defaults to a preview of the runs; set dryRun:false to delete once and verify they are gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteRfPlanningHistory',
            mutationSummary('delete-rf-planning-history', (args) => (args.historyIds as string[]).join(', ')),
            async ({ historyIds, siteId, customHeaders, dryRun }) => {
                const ids = [...new Set(historyIds)];
                const runs = toRecords(await client.listRfPlanningHistory(siteId, customHeaders));
                const targets = ids.map((id) => {
                    const run = runs.find((record) => recordId(record, ID_KEYS) === id);
                    if (!run) throw new Error(`No WLAN optimization run ${id} exists in this site. No request was sent.`);
                    return run;
                });
                const preview = targets.map((run) => pick(run, ['planningHistroyId', 'time', 'mode', 'apNum', 'isAppliedSuccess', 'msg']));
                if (dryRun) return { accepted: true, dryRun: true, target: preview };
                const times = targets.map((run) => run.time).filter((time): time is number => typeof time === 'number');
                return await applyAndVerify({
                    label: 'WLAN optimization run',
                    action: 'deletion',
                    write: () =>
                        ids.length === 1
                            ? client.deleteRfPlanningHistory(ids[0], siteId, customHeaders)
                            : // 6.3 refuses the batch route (-1) unless it also gets a window holding the runs.
                              client.deleteRfPlanningHistories(ids, Math.min(...times) - 1000, Math.max(...times) + 1000, siteId, customHeaders),
                    read: async () => {
                        const left = toRecords(await client.listRfPlanningHistory(siteId, customHeaders)).map((run) => recordId(run, ID_KEYS));
                        return { remaining: ids.filter((id) => left.includes(id)) };
                    },
                    requested: { remaining: [] },
                });
            }
        )
    );
}
