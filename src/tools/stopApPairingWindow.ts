import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { NOT_BRIDGE_NOTE } from './apBridgeShared.js';
import { dryRunSchema, mutationSummary, runAction } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the bridge access point from listDevices.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApPairingWindowResult' | 'stopApPairingWindow'>;

export function registerStopApPairingWindowTool(server: McpServer, client: Client): void {
    server.registerTool(
        'stopApPairingWindow',
        {
            description: `Close the pairing window of a bridge (P2P) main AP. ${NOT_BRIDGE_NOTE} Defaults to a preview of the current pairing window; set dryRun:false to send once.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'stopApPairingWindow',
            mutationSummary('stop-ap-pairing-window', (args) => String(args.apMac)),
            async ({ apMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'bridge pairing window stop',
                    dryRun,
                    preflight: async () => ({ apMac, pairingWindow: await client.getApPairingWindowResult(apMac, siteId, customHeaders) }),
                    write: () => client.stopApPairingWindow(apMac, siteId, customHeaders),
                    warnings: ['Client APs that have not finished pairing stop pairing.'],
                })
        )
    );
}
