import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { apUplinkPayloadSchema } from '../omadaClient/aps.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings, toRecords } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const uplinkSchema = apUplinkPayloadSchema.refine((value) => value.auto || Boolean(value.port), 'A fixed uplink (auto false) needs port.');

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
    payload: uplinkSchema.describe('auto true lets the AP pick its uplink port; auto false fixes it to port (a port id from getApUplinkConfig).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApUplinkConfig' | 'setApUplinkConfig'>;

export function registerSetApUplinkConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApUplinkConfig',
        {
            description:
                'Choose the uplink port of an access point with several Ethernet ports, or let it choose automatically. Fixing a port that is not cabled cuts the AP off until it is reset. APs with one uplink answer -39384 on read, so no preview or verification is possible for them. Defaults to a preview of getApUplinkConfig; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApUplinkConfig',
            mutationSummary('set-ap-uplink-config', (args) => String(args.apMac)),
            async ({ apMac, payload, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'AP uplink',
                    // The spec returns a one-item list; take the record either way.
                    read: async () => {
                        const value: unknown = await client.getApUplinkConfig(apMac, siteId, customHeaders);
                        return isRecord(value) ? value : toRecords(value)[0];
                    },
                    payload,
                    dryRun,
                    write: () => client.setApUplinkConfig(apMac, payload, siteId, customHeaders),
                    warnings: ['A fixed uplink port that is not cabled leaves the AP offline until it is reset.'],
                })
        )
    );
}
