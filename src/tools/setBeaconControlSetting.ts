import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { airtimeFairnessSettingVOSchema, beaconControlVOSchema } from '../omadaClient/requestSchemas.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, type RecordLike, runSettings } from './resourceMutationShared.js';
import { mergeSettingSections } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    beaconControl: beaconControlVOSchema
        .partial()
        .optional()
        .describe(
            'Beacon control fields to change, per band (2g, 5g, 6g): beaconInterval (40-500), beaconIntvMode, dtimPeriod (1-255), rtsThreshold (1-2347), fragmentationThreshold (256-2346), probe response retransmissions and reply threshold.'
        ),
    airtimeFairness: airtimeFairnessSettingVOSchema.partial().optional().describe('Airtime fairness per band: enable2g, enable5g, enable6g.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getBeaconControlSetting' | 'setBeaconControlSetting'>;

const ALLOWED = { beaconControl: Object.keys(beaconControlVOSchema.shape), airtimeFairness: Object.keys(airtimeFairnessSettingVOSchema.shape) };

export function registerSetBeaconControlSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setBeaconControlSetting',
        {
            description:
                'Change the site beacon control (beacon interval, DTIM, RTS and fragmentation thresholds, probe response settings per band) and airtime fairness. Only the fields sent change; the rest of each section keeps its current values. APs re-provision their radios, so wireless clients can briefly disconnect. Defaults to a preview of the current setting and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setBeaconControlSetting',
            mutationSummary('set-beacon-control-setting', (args) => args.siteId ?? 'default-site'),
            async ({ beaconControl, airtimeFairness, siteId, customHeaders, dryRun }) => {
                const payload: RecordLike = Object.fromEntries(
                    Object.entries({ beaconControl, airtimeFairness }).filter(
                        ([, section]) => section !== undefined && Object.keys(section).length > 0
                    )
                );
                if (Object.keys(payload).length === 0)
                    throw new Error('Send at least one beaconControl or airtimeFairness field to change. No request was sent.');
                const read = (): Promise<unknown> => client.getBeaconControlSetting(siteId, customHeaders);
                return await runSettings({
                    label: 'beacon control',
                    read,
                    payload,
                    dryRun,
                    write: async () =>
                        await client.setBeaconControlSetting(
                            mergeSettingSections(await read(), payload, ALLOWED) as Parameters<Client['setBeaconControlSetting']>[0],
                            siteId,
                            customHeaders
                        ),
                    warnings: ['APs in the site re-provision their radios with the new beacon settings; wireless clients can briefly disconnect.'],
                });
            }
        )
    );
}
