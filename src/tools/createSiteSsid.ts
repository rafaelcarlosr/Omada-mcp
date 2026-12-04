import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { withOpenSsidDefaults } from '../omadaClient/network.js';
import { siteSsidPayloadSchema } from '../omadaClient/wireless.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    payload: siteSsidPayloadSchema.describe(
        'SSID (official CreateSsidOpenApiVO, v2). chooseDevices is required: 0 every AP group, 1 only apGroupIds (getApGroupList). security: 0 open, 2 WPA-Enterprise (entSetting), 3 WPA-Personal (pskSetting.securityKey), 4/5 PPSK (ppskSetting). broadcast false hides the name; ssidEnable false keeps it off. Security settings are write-only and are not verified by readback.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createSiteSsid' | 'listSiteSsids' | 'getSsidConfig'>;

export function registerCreateSiteSsidTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createSiteSsid',
        {
            description:
                'Create an SSID for the site (v2), on every AP group or on chosen AP groups, without picking a WLAN group. APs in those groups start broadcasting it once enabled, which can briefly interrupt their radios. Defaults to a preview; set dryRun:false to create once and verify by reading the SSID back.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createSiteSsid',
            mutationSummary('create-site-ssid', (args) => String((args.payload as { name?: unknown } | undefined)?.name ?? 'SSID')),
            async ({ payload, siteId, customHeaders, dryRun }) =>
                await runCreate({
                    spec: {
                        label: 'SSID',
                        list: () => client.listSiteSsids(siteId, customHeaders),
                        detail: (ssidId) => client.getSsidConfig(ssidId, siteId, customHeaders),
                        idKeys: ['ssidId', 'id'],
                        normalize: withOpenSsidDefaults,
                        // 6.3 reads deviceType back as 3 whatever was sent.
                        writeOnly: ['pskSetting', 'entSetting', 'ppskSetting', 'hidePwd', 'deviceType'],
                    },
                    payload,
                    dryRun,
                    write: () => client.createSiteSsid(payload, siteId, customHeaders),
                    warnings: ['APs in the chosen AP groups re-provision their radios, which can briefly disconnect wireless clients.'],
                })
        )
    );
}
