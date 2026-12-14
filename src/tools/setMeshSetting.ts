import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { meshSettingVOSchema } from '../omadaClient/requestSchemas.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';
import { isRecord, mergeSettingSections } from './settingSections.js';

const meshChangeSchema = meshSettingVOSchema
    .partial()
    .refine((value) => Object.values(value).some((field) => field !== undefined), 'Send at least one mesh field to change.');

const inputSchema = siteInputSchema.extend({
    mesh: meshChangeSchema.describe(
        'Mesh fields to change: meshEnable, autoFailoverEnable, defGatewayEnable (true detects connectivity through the default gateway; false pings gateway, an IPv4 address you give), fullSector (full-sector DFS).'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getMeshSetting' | 'setMeshSetting'>;

const ALLOWED = { mesh: Object.keys(meshSettingVOSchema.shape) };

export function registerSetMeshSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setMeshSetting',
        {
            description:
                'Change the site mesh setting (mesh, auto failover, connectivity detection and full-sector DFS). Only the fields sent change; the rest keep their current values. Turning mesh off disconnects APs that reach the network only through a mesh uplink. Defaults to a preview of the current setting and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setMeshSetting',
            mutationSummary('set-mesh-setting', (args) => args.siteId ?? 'default-site'),
            async ({ mesh, siteId, customHeaders, dryRun }) => {
                const read = (): Promise<unknown> => client.getMeshSetting(siteId, customHeaders);
                const current = await read();
                const merged = mergeSettingSections(current, { mesh }, ALLOWED);
                const next = merged.mesh as z.infer<typeof meshSettingVOSchema>;
                if (next.defGatewayEnable === false && !next.gateway) {
                    throw new Error('Connectivity detection by a custom IP (defGatewayEnable false) needs gateway. No request was sent.');
                }
                return await runSettings({
                    label: 'mesh',
                    read,
                    payload: { mesh },
                    dryRun,
                    write: async () =>
                        await client.setMeshSetting(
                            mergeSettingSections(await read(), { mesh }, ALLOWED) as Parameters<Client['setMeshSetting']>[0],
                            siteId,
                            customHeaders
                        ),
                    warnings: [
                        isRecord(current) && isRecord(current.mesh) && current.mesh.meshEnable === true && mesh.meshEnable === false
                            ? 'Mesh is being turned off: APs that reach the network only through a mesh uplink go offline.'
                            : 'APs in the site re-provision with the new mesh setting; wireless clients can briefly disconnect.',
                    ],
                });
            }
        )
    );
}
