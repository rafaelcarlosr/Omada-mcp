import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, normalizeMac, pick, runAction, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of an access point from listInterferenceDetectionAps.'),
    enableWifiInterference: z.boolean().optional().describe('Detect neighbouring Wi-Fi networks.'),
    enableInterference: z.boolean().optional().describe('Detect non-Wi-Fi interference, where the AP supports it.'),
    enableChannelUtil: z.boolean().optional().describe('Measure channel utilization, where the AP supports it.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listInterferenceDetectionAps' | 'getApInterferenceDetectionStatus' | 'startApInterferenceDetection'>;

export function registerStartApInterferenceDetectionTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startApInterferenceDetection',
        {
            description:
                'Start interference detection on one access point. At least one check must be enabled. The AP leaves its channel for a few minutes, so its clients can see short interruptions. Follow it with getApInterferenceDetectionStatus (status 2 while running), then listApWifiInterference, listApInterference and getApChannelLoad. A run whose APs report nothing (a check the AP cannot run, or an AP that does not answer) ends after about 15 minutes without results; listInterferenceDetectionHistoryAps shows what each AP supports. Defaults to a preview; set dryRun:false to start once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startApInterferenceDetection',
            mutationSummary('start-ap-interference-detection', (args) => String(args.apMac)),
            async ({ apMac, enableWifiInterference, enableInterference, enableChannelUtil, siteId, customHeaders, dryRun }) => {
                const checks = Object.fromEntries(
                    Object.entries({ enableWifiInterference, enableInterference, enableChannelUtil }).filter(([, value]) => value !== undefined)
                );
                if (!Object.values(checks).some(Boolean)) {
                    throw new Error(
                        'Enable at least one check (enableWifiInterference, enableInterference or enableChannelUtil). No request was sent.'
                    );
                }
                return await runAction({
                    label: 'interference detection',
                    dryRun,
                    preflight: async () => {
                        const ap = toRecords(await client.listInterferenceDetectionAps(siteId, customHeaders)).find(
                            (record) => typeof record.mac === 'string' && normalizeMac(record.mac) === normalizeMac(apMac)
                        );
                        if (!ap) {
                            throw new Error(
                                `AP ${apMac} is not available for interference detection: it is already scanning, or it cannot run it in this site (see listInterferenceDetectionAps). No request was sent.`
                            );
                        }
                        const status = await client.getApInterferenceDetectionStatus(apMac, siteId, customHeaders);
                        if ((status as { status?: unknown })?.status === 2) {
                            throw new Error(`Interference detection is already running on ${apMac}. No request was sent.`);
                        }
                        return { ...pick(ap, ['mac', 'name', 'model', 'status']), checks, currentStatus: status };
                    },
                    write: () => client.startApInterferenceDetection(apMac, checks, siteId, customHeaders),
                    warnings: ['The AP leaves its channel while it measures; its clients can see short interruptions.'],
                });
            }
        )
    );
}
