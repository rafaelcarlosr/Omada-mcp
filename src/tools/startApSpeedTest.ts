import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runAction } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the main (uplink) AP from listDevices.'),
    childMac: deviceMacSchema.describe('MAC address of its mesh or bridge client AP (or the main AP itself, as the spec allows).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getSpeedTestResults' | 'startApSpeedTest'>;

export function registerStartApSpeedTestTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startApSpeedTest',
        {
            description:
                'Start a wireless speed test between a main AP and its mesh or bridge client AP; read the outcome with getSpeedTestResults. The test loads the link for its duration. On a wired AP without a mesh or bridge client the results read already fails ("There have no Client AP connected") and the start answers -39362 (seen on an EAP610). Defaults to a preview of the last results; set dryRun:false to send once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startApSpeedTest',
            mutationSummary('start-ap-speed-test', (args) => String(args.apMac)),
            async ({ apMac, childMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'AP speed test',
                    dryRun,
                    preflight: async () => ({ apMac, childMac, lastResults: await client.getSpeedTestResults(apMac, siteId, customHeaders) }),
                    write: () => client.startApSpeedTest(apMac, dashMac(childMac), siteId, customHeaders),
                    warnings: ['The test saturates the wireless link between the two APs while it runs.'],
                })
        )
    );
}
