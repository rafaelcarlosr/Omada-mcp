import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, pick, requireByMac, runAction, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of an adopted access point from listDevices.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDevices' | 'stopApSpectralScan'>;

export function registerStopApSpectralScanTool(server: McpServer, client: Client): void {
    server.registerTool(
        'stopApSpectralScan',
        {
            description:
                'Stop a running environment (spectral) scan on one access point so it returns to normal service. getApSpectralScanHistory keeps the last results. Defaults to a preview; set dryRun:false to stop once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'stopApSpectralScan',
            mutationSummary('stop-ap-spectral-scan', (args) => String(args.apMac)),
            async ({ apMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'spectral scan stop',
                    dryRun,
                    preflight: async () => {
                        const devices = toRecords(await client.listDevices(siteId, customHeaders)).filter((device) => device.type === 'ap');
                        return pick(requireByMac(devices, apMac, 'access point'), ['mac', 'name', 'model', 'status']);
                    },
                    write: () => client.stopApSpectralScan(apMac, siteId, customHeaders),
                })
        )
    );
}
