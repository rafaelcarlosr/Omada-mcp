import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    mode: z
        .union([z.literal(0), z.literal(1), z.literal(2)])
        .describe('Band steering for multi-band SSIDs: 0 disabled, 1 prefer 5/6 GHz, 2 balance.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getBandSteeringSetting' | 'setBandSteeringSetting'>;

export function registerSetBandSteeringSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setBandSteeringSetting',
        {
            description:
                'Change the site band steering mode for multi-band SSIDs: 0 disabled, 1 prefer 5/6 GHz, 2 balance between bands. Per-SSID band steering is set with setSsidConfig. Defaults to a preview of the current setting and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setBandSteeringSetting',
            mutationSummary('set-band-steering-setting', (args) => args.siteId ?? 'default-site'),
            async ({ mode, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'band steering',
                    read: () => client.getBandSteeringSetting(siteId, customHeaders),
                    payload: { bandSteeringForMultiBand: { mode } },
                    dryRun,
                    write: () => client.setBandSteeringSetting({ bandSteeringForMultiBand: { mode } }, siteId, customHeaders),
                    warnings: ['Steering changes which band clients join; some clients can reconnect.'],
                })
        )
    );
}
