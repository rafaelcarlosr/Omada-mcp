import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { refuseBuiltInProfile, switchProfileSpec } from './switchProfileShared.js';

const inputSchema = siteInputSchema.extend({
    profileId: z.string().trim().min(1).describe('Switch profile ID (listSwitchProfiles).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteSwitchProfile' | 'listSwitchProfiles'>;

export function registerDeleteSwitchProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteSwitchProfile',
        {
            description:
                'Delete a custom switch port profile (v2); built-in profiles are refused. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteSwitchProfile',
            mutationSummary('delete-switch-profile', (args) => String(args.profileId)),
            async ({ profileId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: switchProfileSpec(client, siteId, customHeaders),
                    id: profileId,
                    dryRun,
                    guard: refuseBuiltInProfile,
                    write: () => client.deleteSwitchProfile(profileId, siteId, customHeaders),
                })
        )
    );
}
