import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary } from './resourceMutationShared.js';
import { readExcludedApMacs } from './rfPlanningShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z.array(deviceMacSchema).min(1).describe('MACs of access points in listRfPlanningExcludedAps to include in WLAN optimization again.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listRfPlanningExcludedAps' | 'removeRfPlanningExcludedAps'>;

export function registerRemoveRfPlanningExcludedApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'removeRfPlanningExcludedAps',
        {
            description:
                'Include excluded access points in WLAN optimization (RF planning) again, so later runs can change their channel, width and power. Only the listed APs are removed from the excluded list. Defaults to a preview; set dryRun:false to apply once and verify with listRfPlanningExcludedAps.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'removeRfPlanningExcludedAps',
            mutationSummary('remove-rf-planning-excluded-aps', (args) => (args.apMacs as string[]).join(', ')),
            async ({ apMacs, siteId, customHeaders, dryRun }) => {
                const wanted = [...new Set(apMacs.map(dashMac))].sort();
                const excludedNow = await readExcludedApMacs(client, siteId, customHeaders);
                const present = wanted.filter((mac) => excludedNow.includes(mac));
                const target = { remove: present, notExcluded: wanted.filter((mac) => !excludedNow.includes(mac)) };
                if (dryRun) return { accepted: true, dryRun: true, target };
                if (present.length === 0)
                    return { noOp: true, writeAcknowledged: false, target, verification: { status: 'verified', attempts: 0, differences: [] } };
                return await applyAndVerify({
                    label: 'WLAN optimization exclusion',
                    action: 'deletion',
                    write: () => client.removeRfPlanningExcludedAps(present, siteId, customHeaders),
                    read: async () => {
                        const excluded = await readExcludedApMacs(client, siteId, customHeaders);
                        return { stillExcluded: present.filter((mac) => excluded.includes(mac)) };
                    },
                    requested: { stillExcluded: [] },
                });
            }
        )
    );
}
