import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { wrapMutationToolHandler } from '../server/common.js';
import { monitorChangeSchema, removeMonitored } from './intelliRecoverShared.js';
import { mutationSummary } from './resourceMutationShared.js';

const inputSchema = monitorChangeSchema;

export function registerRemoveIntelliRecoverClientsTool(server: McpServer, client: Parameters<typeof removeMonitored>[0]): void {
    server.registerTool(
        'removeIntelliRecoverClients',
        {
            description:
                'Remove clients from Intelli Recover monitoring. Defaults to a preview; set dryRun:false to remove once and verify the list.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'removeIntelliRecoverClients',
            mutationSummary('remove-intelli-recover-clients', (args) => (args.macs as string[]).join(', ')),
            async ({ macs, siteId, customHeaders, dryRun }) => await removeMonitored(client, 'client', macs, dryRun, { siteId, customHeaders })
        )
    );
}
