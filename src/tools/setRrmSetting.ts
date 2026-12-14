import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { rrmSettingPayloadSchema } from '../omadaClient/rfPlanning.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, pick, runSettings } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    payload: rrmSettingPayloadSchema
        .partial()
        .describe(
            'RRM fields to change: mode (0 disabled, 1 adaptive), timeRangeEnable, timeRangeId (a time range profile from getTimeRangeProfileList) and timeRangeAction (0 outside the range, 1 inside it).'
        ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getRrmSetting' | 'setRrmSetting'>;

const FIELDS = Object.keys(rrmSettingPayloadSchema.shape);

export function registerSetRrmSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setRrmSetting',
        {
            description:
                'Change automatic WLAN optimization (RRM): mode 1 lets the controller adjust channel, width and power of the RRM-capable APs on its own (listRrmIncompatibleAps shows the others), optionally only inside or outside a time range. Only the fields sent change. The controller needs an SSID on each band (-34800) and refuses changes while an optimization runs (-34803); after an RRM run was started and cancelled in the lab, that lasted about 70 minutes and cleared on its own. Defaults to a preview of the current setting and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setRrmSetting',
            mutationSummary('set-rrm-setting', (args) => args.siteId ?? 'default-site'),
            async ({ payload, siteId, customHeaders, dryRun }) => {
                if (Object.keys(payload).length === 0) throw new Error('Send at least one RRM field to change. No request was sent.');
                const read = (): Promise<unknown> => client.getRrmSetting(siteId, customHeaders);
                const current = await read();
                const next = { ...(isRecord(current) ? pick(current, FIELDS) : {}), ...payload };
                if (next.timeRangeEnable === true && !next.timeRangeId) {
                    throw new Error('A time range (timeRangeEnable true) needs timeRangeId. No request was sent.');
                }
                return await runSettings({
                    label: 'RRM',
                    read,
                    payload,
                    dryRun,
                    write: () => client.setRrmSetting(rrmSettingPayloadSchema.parse(next), siteId, customHeaders),
                    warnings:
                        next.mode === 1
                            ? ['Adaptive mode changes AP channels, widths and power without asking; clients reconnect when their AP changes channel.']
                            : [],
                });
            }
        )
    );
}
