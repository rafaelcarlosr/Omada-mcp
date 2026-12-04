import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, requireByMac, runAction } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of an outdoor access point with GPS, from listDevices.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDevices' | 'updateApGpsLocation'>;

export function registerUpdateApGpsLocationTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateApGpsLocation',
        {
            description:
                "Replace an access point's stored location with the position its own GPS reports. APs without GPS answer -44205 (seen on an EAP610). Defaults to a preview of the AP; set dryRun:false to send once.",
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateApGpsLocation',
            mutationSummary('update-ap-gps-location', (args) => String(args.apMac)),
            async ({ apMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'AP GPS location update',
                    dryRun,
                    preflight: async () => ({ ap: requireByMac(await client.listDevices(siteId, customHeaders), apMac, 'device') }),
                    write: () => client.updateApGpsLocation(apMac, siteId, customHeaders),
                })
        )
    );
}
