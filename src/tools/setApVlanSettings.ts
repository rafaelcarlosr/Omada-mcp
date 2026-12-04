import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { AP_VLAN_DESCRIPTION, AP_VLAN_WARNING, apVlanChangeSchema } from './apVlanShared.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
    payload: apVlanChangeSchema.describe(AP_VLAN_DESCRIPTION),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApVlanSettings' | 'setApVlanSettings'>;

export function registerSetApVlanSettingsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApVlanSettings',
        {
            description: `Change the management and VoIP VLAN of one access point. ${AP_VLAN_WARNING} Defaults to a preview of getApVlanSettings and the differences; set dryRun:false to apply once and verify by readback. For several APs use setApsVlanSettings.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApVlanSettings',
            mutationSummary('set-ap-vlan-settings', (args) => String(args.apMac)),
            async ({ apMac, payload, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'AP VLAN',
                    read: () => client.getApVlanSettings(apMac, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setApVlanSettings(apMac, payload, siteId, customHeaders),
                    warnings: [AP_VLAN_WARNING],
                })
        )
    );
}
