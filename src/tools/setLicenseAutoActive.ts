import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';
import { controllerInputSchema } from './siteAdminShared.js';

const inputSchema = controllerInputSchema.extend({
    autoActive: z.boolean().describe('Activate licenses on newly adopted devices automatically.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getLicenseAutoActive' | 'setLicenseAutoActive'>;

export function registerSetLicenseAutoActiveTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setLicenseAutoActive',
        {
            description:
                'Turn automatic license activation for new devices on or off, controller-wide. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setLicenseAutoActive',
            mutationSummary('set-license-auto-active', () => 'controller'),
            async ({ autoActive, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'license auto-activation',
                    read: () => client.getLicenseAutoActive(customHeaders),
                    payload: { autoActive },
                    dryRun,
                    write: () => client.setLicenseAutoActive(autoActive, customHeaders),
                })
        )
    );
}
