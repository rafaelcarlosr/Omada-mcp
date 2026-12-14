import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { checkCliPayload, cliConfigPayloadSchema } from '../omadaClient/cliConfigs.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { CLI_WARNING, cliConfigSpec, cliFieldsSchema, cliTypeInputSchema, normalizeCliDevices } from './cliConfigShared.js';
import { definedFields, dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    cliType: cliTypeInputSchema,
    name: cliConfigPayloadSchema.shape.name.describe('Name, 1-64 characters, unique among configurations of this type.'),
    ...cliFieldsSchema,
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createCliConfig' | 'listCliConfigs' | 'getCliConfig'>;

export function registerCreateCliConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createCliConfig',
        {
            description: `Save a switch CLI configuration (site, device or model CLI). ${CLI_WARNING} Defaults to a preview; set dryRun:false to save once and verify the content by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createCliConfig',
            mutationSummary('create-cli-config', (args) => String(args.name)),
            async ({ cliType, name, description, cliConfig, devices, model, modelVersion, siteId, customHeaders, dryRun }) => {
                const payload = normalizeCliDevices(
                    cliConfigPayloadSchema.parse(definedFields({ name, description, cliConfig, devices, model, modelVersion }))
                );
                checkCliPayload(cliType, payload);
                return await runCreate({
                    spec: cliConfigSpec(client, cliType, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.createCliConfig(cliType, payload, siteId, customHeaders),
                    warnings: [CLI_WARNING],
                });
            }
        )
    );
}
