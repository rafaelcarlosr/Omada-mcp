import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { checkCliPayload, cliConfigPayloadSchema } from '../omadaClient/cliConfigs.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { CLI_WARNING, cliConfigSpec, cliFieldsSchema, cliTypeInputSchema, normalizeCliDevices, refuseActiveCli } from './cliConfigShared.js';
import { definedFields, dryRunSchema, mutationSummary, pick, runUpdate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    cliType: cliTypeInputSchema,
    configId: z.string().trim().min(1).describe('CLI configuration ID (listCliConfigs).'),
    name: cliConfigPayloadSchema.shape.name.optional().describe('New name, 1-64 characters.'),
    ...cliFieldsSchema,
    cliConfig: cliFieldsSchema.cliConfig.optional(),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateCliConfig' | 'listCliConfigs' | 'getCliConfig'>;

const KEPT = ['name', 'description', 'cliConfig', 'devices', 'model', 'modelVersion'] as const;

/** A bound device as read (with name and model) reduced to what the save route takes. */
function boundDevice(device: Record<string, unknown>): Record<string, unknown> {
    return definedFields({ deviceMac: device.deviceMac, variableMap: device.variableMap });
}

export function registerUpdateCliConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateCliConfig',
        {
            description: `Change an inactive switch CLI configuration; fields left out keep their current values (6.3 replaces the whole configuration, so they are sent back). Active (applied) configurations are refused. ${CLI_WARNING} Defaults to a preview; set dryRun:false to save once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateCliConfig',
            mutationSummary('update-cli-config', (args) => String(args.configId)),
            async ({ cliType, configId, name, description, cliConfig, devices, model, modelVersion, siteId, customHeaders, dryRun }) => {
                const changes = normalizeCliDevices(definedFields({ name, description, cliConfig, devices, model, modelVersion }));
                if (!Object.keys(changes).length) throw new Error('Send at least one field to change.');
                const spec = cliConfigSpec(client, cliType, siteId, customHeaders);
                let merged: ReturnType<typeof cliConfigPayloadSchema.parse> | undefined;
                return await runUpdate({
                    spec,
                    id: configId,
                    payload: changes,
                    dryRun,
                    guard: async (record) => {
                        refuseActiveCli(record);
                        const current = pick((await spec.detail?.(configId)) as Record<string, unknown>, KEPT);
                        if (Array.isArray(current.devices)) current.devices = current.devices.map(boundDevice);
                        merged = cliConfigPayloadSchema.parse(definedFields({ ...current, ...changes }));
                        checkCliPayload(cliType, merged);
                    },
                    write: async () => await client.updateCliConfig(cliType, configId, merged as NonNullable<typeof merged>, siteId, customHeaders),
                    warnings: [CLI_WARNING],
                });
            }
        )
    );
}
