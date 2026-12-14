import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { runApBatch } from './apBatchShared.js';
import { definedFields, dryRunSchema, mutationSummary } from './resourceMutationShared.js';
import { AP_LAG_DESCRIPTION, apLagChangeSchema } from './setApLagConfig.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z.array(deviceMacSchema).min(1).max(100).describe('MAC addresses of the access points from listDevices.'),
    payload: apLagChangeSchema.describe(AP_LAG_DESCRIPTION),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApLagConfig' | 'setApsLagConfig'>;

export function registerSetApsLagConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApsLagConfig',
        {
            description:
                "Apply one LAG setting to several access points in a single request. The switch ports must be aggregated to match. The controller answers success even for APs without LAG and reports them per AP (-39413); those are listed under failures and the others are verified one by one. Defaults to a preview of each AP's getApLagConfig; set dryRun:false to apply once.",
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApsLagConfig',
            mutationSummary('set-aps-lag-config', (args) => `${(args.apMacs as string[]).length} APs`),
            async ({ apMacs, payload, siteId, customHeaders, dryRun }) => {
                const macs = apMacs.map(dashMac);
                return await runApBatch({
                    label: 'AP LAG',
                    macs,
                    planned: payload,
                    dryRun,
                    read: (mac) => client.getApLagConfig(mac, siteId, customHeaders),
                    requested: definedFields(payload),
                    write: () => client.setApsLagConfig({ ...payload, apMacList: macs }, siteId, customHeaders),
                    warnings: ['The connected switch ports must be aggregated to match, or the APs can lose their uplink.'],
                });
            }
        )
    );
}
