import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { NOT_BRIDGE_NOTE } from './apBridgeShared.js';
import { dryRunSchema, mutationSummary, runAction } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the bridge access point from listDevices.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApPairingWindowResult' | 'startApPairingWindow'>;

export function registerStartApPairingWindowTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startApPairingWindow',
        {
            description: `Open the pairing window of a bridge (P2P) main AP so new client bridge APs can pair; follow it with getApPairingWindowResult and close it with stopApPairingWindow. ${NOT_BRIDGE_NOTE} Defaults to a preview of the current pairing window; set dryRun:false to send once.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startApPairingWindow',
            mutationSummary('start-ap-pairing-window', (args) => String(args.apMac)),
            async ({ apMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'bridge pairing window',
                    dryRun,
                    preflight: async () => ({ apMac, pairingWindow: await client.getApPairingWindowResult(apMac, siteId, customHeaders) }),
                    write: () => client.startApPairingWindow(apMac, siteId, customHeaders),
                    warnings: ['Any bridge AP in range can pair while the window is open.'],
                })
        )
    );
}
