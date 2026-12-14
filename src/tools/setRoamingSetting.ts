import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { roamingOpenApiVOSchema } from '../omadaClient/requestSchemas.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';
import { mergeSettingSections } from './settingSections.js';

const roamingChangeSchema = roamingOpenApiVOSchema
    .pick({ fastRoamingEnable: true, aiRoamingEnable: true, nonStickRoamingEnable: true })
    .partial()
    .refine((value) => Object.values(value).some((field) => field !== undefined), 'Send at least one roaming field to change.');

const inputSchema = siteInputSchema.extend({
    roaming: roamingChangeSchema.describe(
        'Roaming fields to change: fastRoamingEnable (802.11r/k/v fast roaming), aiRoamingEnable (takes effect only with fast roaming on), nonStickRoamingEnable.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getRoamingSetting' | 'setRoamingSetting'>;

const ALLOWED = { roaming: Object.keys(roamingOpenApiVOSchema.shape) };

export function registerSetRoamingSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setRoamingSetting',
        {
            description:
                'Change the site roaming setting (fast roaming, AI roaming, non-stick roaming). Only the fields sent change; the rest keep their current values. APs re-provision, so wireless clients can briefly disconnect. Defaults to a preview of the current setting and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setRoamingSetting',
            mutationSummary('set-roaming-setting', (args) => args.siteId ?? 'default-site'),
            async ({ roaming, siteId, customHeaders, dryRun }) => {
                const read = (): Promise<unknown> => client.getRoamingSetting(siteId, customHeaders);
                return await runSettings({
                    label: 'roaming',
                    read,
                    payload: { roaming },
                    dryRun,
                    write: async () =>
                        await client.setRoamingSetting(
                            mergeSettingSections(await read(), { roaming }, ALLOWED) as Parameters<Client['setRoamingSetting']>[0],
                            siteId,
                            customHeaders
                        ),
                    warnings: ['APs in the site re-provision with the new roaming setting; wireless clients can briefly disconnect.'],
                });
            }
        )
    );
}
