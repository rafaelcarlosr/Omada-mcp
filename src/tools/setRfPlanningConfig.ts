import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { customSettingVOSchema } from '../omadaClient/requestSchemas.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    mode: z.union([z.literal(0), z.literal(1)]).describe('0 automatic configuration, 1 custom configuration (customSetting).'),
    customSetting: customSettingVOSchema
        .optional()
        .describe(
            'Required for mode 1: which parts a WLAN optimization run deploys (channelDeployEnable, channelWidthDeployEnable, bandDeployEnable, powerAdjustEnable) and optional advancedSetting (excluded 5 GHz channels, power and width ranges, power threshold).'
        ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getRadioFrequencyPlanningConfig' | 'setRfPlanningConfig'>;

export function registerSetRfPlanningConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setRfPlanningConfig',
        {
            description:
                'Change what a WLAN optimization (RF planning) run deploys: automatic, or custom with channel, channel width, band and power adjustment switched on or off. Nothing changes on the APs until a run starts (startRfPlanning). Defaults to a preview of the current config (getRadioFrequencyPlanningConfig) and differences; set dryRun:false to apply once and verify by readback. advancedSetting is not returned by the controller and is not verified.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setRfPlanningConfig',
            mutationSummary('set-rf-planning-config', (args) => args.siteId ?? 'default-site'),
            async ({ mode, customSetting, siteId, customHeaders, dryRun }) => {
                if (mode === 1 && customSetting === undefined)
                    throw new Error('Custom configuration (mode 1) needs customSetting. No request was sent.');
                return await runSettings({
                    label: 'WLAN optimization config',
                    read: () => client.getRadioFrequencyPlanningConfig(siteId, customHeaders),
                    // The readback is flat: the custom flags sit next to mode.
                    payload: { mode, ...customSetting },
                    writeOnly: ['advancedSetting'],
                    dryRun,
                    write: () => client.setRfPlanningConfig(customSetting === undefined ? { mode } : { mode, customSetting }, siteId, customHeaders),
                });
            }
        )
    );
}
