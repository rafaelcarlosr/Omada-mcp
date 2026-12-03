import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, normalizeMac, pick, recordId, runAction, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z
        .array(deviceMacSchema)
        .min(1)
        .describe('MACs of the access points to scan, from listInterferenceDetectionAps. Only the listed APs are scanned.'),
    enableWifiInterference: z.boolean().optional().describe('Detect neighbouring Wi-Fi networks.'),
    enableInterference: z.boolean().optional().describe('Detect non-Wi-Fi interference, where the AP supports it.'),
    enableChannelUtil: z.boolean().optional().describe('Measure channel utilization, where the AP supports it.'),
    dryRun: dryRunSchema,
});

type Client = Pick<
    OmadaClient,
    'listInterferenceDetectionAps' | 'getInterferenceDetectionUnsupportedAps' | 'listInterferenceDetectionHistory' | 'startBatchInterferenceDetection'
>;

const WARNING = 'Scanning APs leave their channel while they measure; their clients can see short interruptions until the run ends.';

export function registerStartBatchInterferenceDetectionTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startBatchInterferenceDetection',
        {
            description:
                'Start interference detection on the listed access points (only those; the controller options for every AP or all but some are not offered). At least one check must be enabled. Scanning APs leave their channel for a few minutes, so their clients can see short interruptions. The result carries the new historyId: follow it with getBatchInterferenceDetectionStatus, then read listInterferenceDetectionHistoryWifiInterference and related tools. A run whose APs report nothing (a check the AP cannot run, or an AP that does not answer) ends after about 15 minutes without results; listInterferenceDetectionHistoryAps shows what each AP supports. Defaults to a preview; set dryRun:false to start once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startBatchInterferenceDetection',
            mutationSummary('start-batch-interference-detection', (args) => (args.apMacs as string[]).join(', ')),
            async ({ apMacs, enableWifiInterference, enableInterference, enableChannelUtil, siteId, customHeaders, dryRun }) => {
                const checks = { enableWifiInterference, enableInterference, enableChannelUtil };
                if (!Object.values(checks).some(Boolean)) {
                    throw new Error(
                        'Enable at least one check (enableWifiInterference, enableInterference or enableChannelUtil). No request was sent.'
                    );
                }
                let knownRuns = new Set<string | undefined>();
                const started = await runAction({
                    label: 'interference detection',
                    dryRun,
                    preflight: async () => {
                        const capable = toRecords(await client.listInterferenceDetectionAps(siteId, customHeaders));
                        const unsupported = (await client.getInterferenceDetectionUnsupportedAps(siteId, customHeaders)) as { macList?: unknown };
                        const refused = new Set(
                            Array.isArray(unsupported?.macList) ? unsupported.macList.map((mac) => normalizeMac(String(mac))) : []
                        );
                        const aps = apMacs.map((apMac) => {
                            const ap = capable.find((record) => typeof record.mac === 'string' && normalizeMac(record.mac) === normalizeMac(apMac));
                            if (!ap || refused.has(normalizeMac(apMac))) {
                                throw new Error(
                                    `AP ${apMac} is not available for interference detection: it is already scanning, or it cannot run it in this site (see listInterferenceDetectionAps). No request was sent.`
                                );
                            }
                            return pick(ap, ['mac', 'name', 'model', 'status', 'scanStatus']);
                        });
                        knownRuns = new Set(
                            toRecords(await client.listInterferenceDetectionHistory(siteId, customHeaders)).map((run) => recordId(run, ['historyId']))
                        );
                        return { aps, checks };
                    },
                    write: () =>
                        client.startBatchInterferenceDetection(
                            { macList: apMacs, ...Object.fromEntries(Object.entries(checks).filter(([, value]) => value !== undefined)) },
                            siteId,
                            customHeaders
                        ),
                    warnings: [WARNING],
                });
                if (dryRun || started.writeAcknowledged !== true) return started;
                try {
                    const fresh = toRecords(await client.listInterferenceDetectionHistory(siteId, customHeaders))
                        .map((run) => recordId(run, ['historyId']))
                        .filter((id) => !knownRuns.has(id));
                    return fresh.length === 1 ? { ...started, historyId: fresh[0] } : started;
                } catch {
                    return started;
                }
            }
        )
    );
}
