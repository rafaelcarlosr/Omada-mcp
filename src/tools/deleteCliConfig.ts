import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { cliConfigSpec, cliTypeInputSchema, refuseActiveCli } from './cliConfigShared.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    cliType: cliTypeInputSchema,
    configId: z.string().trim().min(1).describe('CLI configuration ID (listCliConfigs).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteCliConfig' | 'listCliConfigs' | 'getCliConfig'>;

export function registerDeleteCliConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteCliConfig',
        {
            description:
                'Delete one inactive switch CLI configuration (6.3 deletes only the first ID of a batch, so this sends one). Active (applied) configurations are refused. Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteCliConfig',
            mutationSummary('delete-cli-config', (args) => String(args.configId)),
            async ({ cliType, configId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: cliConfigSpec(client, cliType, siteId, customHeaders),
                    id: configId,
                    dryRun,
                    guard: refuseActiveCli,
                    write: () => client.deleteCliConfig(cliType, configId, siteId, customHeaders),
                })
        )
    );
}
