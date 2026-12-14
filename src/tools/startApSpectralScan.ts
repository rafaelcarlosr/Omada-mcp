import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, pick, requireByMac, runAction, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of an adopted access point from listDevices.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDevices' | 'startApSpectralScan'>;

export function registerStartApSpectralScanTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startApSpectralScan',
        {
            description:
                'Start an environment (spectral) scan on one access point. While it runs the AP measures the RF spectrum instead of serving clients normally; stop it with stopApSpectralScan. Poll getApSpectralScanResult for samples. Defaults to a preview; set dryRun:false to start once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startApSpectralScan',
            mutationSummary('start-ap-spectral-scan', (args) => String(args.apMac)),
            async ({ apMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'spectral scan start',
                    dryRun,
                    preflight: async () => {
                        const devices = toRecords(await client.listDevices(siteId, customHeaders)).filter((device) => device.type === 'ap');
                        return pick(requireByMac(devices, apMac, 'access point'), ['mac', 'name', 'model', 'status']);
                    },
                    write: () => client.startApSpectralScan(apMac, siteId, customHeaders),
                    warnings: ['The AP measures the RF spectrum while the scan runs; its clients can lose service until stopApSpectralScan.'],
                })
        )
    );
}
