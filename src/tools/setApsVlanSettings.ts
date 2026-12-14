import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { runApBatch } from './apBatchShared.js';
import { AP_VLAN_DESCRIPTION, AP_VLAN_WARNING, apVlanChangeSchema } from './apVlanShared.js';
import { definedFields, dryRunSchema, mutationSummary } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z.array(deviceMacSchema).min(1).max(100).describe('MAC addresses of the access points from listDevices.'),
    payload: apVlanChangeSchema.describe(AP_VLAN_DESCRIPTION),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApVlanSettings' | 'setApsVlanSettings'>;

export function registerSetApsVlanSettingsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApsVlanSettings',
        {
            description: `Apply one management and VoIP VLAN setting to several access points in a single request. ${AP_VLAN_WARNING} The controller reports each AP's own result; refused APs are listed under failures and the others are verified one by one. Defaults to a preview of each AP's getApVlanSettings; set dryRun:false to apply once.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApsVlanSettings',
            mutationSummary('set-aps-vlan-settings', (args) => `${(args.apMacs as string[]).length} APs`),
            async ({ apMacs, payload, siteId, customHeaders, dryRun }) => {
                const macs = apMacs.map(dashMac);
                return await runApBatch({
                    label: 'AP VLAN',
                    macs,
                    planned: payload,
                    dryRun,
                    read: (mac) => client.getApVlanSettings(mac, siteId, customHeaders),
                    requested: definedFields(payload),
                    write: () => client.setApsVlanSettings({ ...payload, apMacList: macs }, siteId, customHeaders),
                    warnings: [AP_VLAN_WARNING],
                });
            }
        )
    );
}
