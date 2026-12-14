import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, pick, requireByMac, toRecords } from './resourceMutationShared.js';
import { readExcludedApMacs } from './rfPlanningShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z.array(deviceMacSchema).min(1).describe('MACs of adopted access points (from listDevices) to keep out of WLAN optimization.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDevices' | 'listRfPlanningExcludedAps' | 'addRfPlanningExcludedAps'>;

export function registerAddRfPlanningExcludedApsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'addRfPlanningExcludedAps',
        {
            description:
                'Exclude access points from WLAN optimization (RF planning): later runs leave their channel, width and power alone. Only the listed APs are added. Defaults to a preview of the APs and which are already excluded; set dryRun:false to apply once and verify with listRfPlanningExcludedAps.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'addRfPlanningExcludedAps',
            mutationSummary('add-rf-planning-excluded-aps', (args) => (args.apMacs as string[]).join(', ')),
            async ({ apMacs, siteId, customHeaders, dryRun }) => {
                const devices = toRecords(await client.listDevices(siteId, customHeaders)).filter((device) => device.type === 'ap');
                const aps = apMacs.map((mac) => pick(requireByMac(devices, mac, 'access point'), ['mac', 'name', 'model', 'status']));
                const wanted = [...new Set(apMacs.map(dashMac))].sort();
                const excludedNow = await readExcludedApMacs(client, siteId, customHeaders);
                const missing = wanted.filter((mac) => !excludedNow.includes(mac));
                if (dryRun)
                    return { accepted: true, dryRun: true, target: { aps, alreadyExcluded: wanted.filter((mac) => excludedNow.includes(mac)) } };
                if (missing.length === 0)
                    return { noOp: true, writeAcknowledged: false, verification: { status: 'verified', attempts: 0, differences: [] } };
                return await applyAndVerify({
                    label: 'WLAN optimization exclusion',
                    action: 'update',
                    write: () => client.addRfPlanningExcludedAps(missing, siteId, customHeaders),
                    read: async () => {
                        const excluded = await readExcludedApMacs(client, siteId, customHeaders);
                        return { excluded: wanted.filter((mac) => excluded.includes(mac)) };
                    },
                    requested: { excluded: wanted },
                });
            }
        )
    );
}
