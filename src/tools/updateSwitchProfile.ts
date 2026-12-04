import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import * as schemas from '../omadaClient/requestSchemas.js';
import { switchProfilePayloadSchema } from '../omadaClient/switchProfiles.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { definedFields, dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';
import { checkNetworkFields, refuseBuiltInProfile, SWITCH_PROFILE_WARNING, switchProfileSpec, writableProfile } from './switchProfileShared.js';

const inputSchema = siteInputSchema.extend({
    profileId: z.string().trim().min(1).describe('Switch profile ID (listSwitchProfiles).'),
    changes: schemas.lanProfileSettingOpenApiVOSchema
        .partial()
        .describe('Fields to change; the rest keep their current values (6.3 replaces the whole profile, so they are sent back).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateSwitchProfile' | 'listSwitchProfiles'>;

export function registerUpdateSwitchProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateSwitchProfile',
        {
            description: `Change a custom switch port profile (v2); fields left out keep their current values. Built-in profiles are refused. ${SWITCH_PROFILE_WARNING} Defaults to a preview; set dryRun:false to apply once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateSwitchProfile',
            mutationSummary('update-switch-profile', (args) => String(args.profileId)),
            async ({ profileId, changes, siteId, customHeaders, dryRun }) => {
                const requested = definedFields(changes);
                if (!Object.keys(requested).length) throw new Error('Send at least one field to change.');
                let merged: z.output<typeof switchProfilePayloadSchema> | undefined;
                return await runUpdate({
                    spec: switchProfileSpec(client, siteId, customHeaders),
                    id: profileId,
                    payload: requested,
                    dryRun,
                    guard: (record) => {
                        refuseBuiltInProfile(record);
                        checkNetworkFields(requested, requested.vlanConfigEnable ?? record.vlanConfigEnable);
                        merged = switchProfilePayloadSchema.parse({ ...writableProfile(record), ...requested });
                    },
                    write: async () => await client.updateSwitchProfile(profileId, merged as NonNullable<typeof merged>, siteId, customHeaders),
                    warnings: [SWITCH_PROFILE_WARNING],
                });
            }
        )
    );
}
