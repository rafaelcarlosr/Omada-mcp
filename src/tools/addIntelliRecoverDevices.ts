import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { wrapMutationToolHandler } from '../server/common.js';
import { addMonitored, monitorChangeSchema } from './intelliRecoverShared.js';
import { mutationSummary } from './resourceMutationShared.js';

const inputSchema = monitorChangeSchema;

export function registerAddIntelliRecoverDevicesTool(server: McpServer, client: Parameters<typeof addMonitored>[0]): void {
    server.registerTool(
        'addIntelliRecoverDevices',
        {
            description:
                'Add devices to Intelli Recover monitoring: when one stops answering, the controller power-cycles its PoE uplink port. Each must be on the eligible list and pass the controller check (6.3 otherwise answers success and adds nothing). Defaults to a preview; set dryRun:false to add once and verify the list.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'addIntelliRecoverDevices',
            mutationSummary('add-intelli-recover-devices', (args) => (args.macs as string[]).join(', ')),
            async ({ macs, siteId, customHeaders, dryRun }) => await addMonitored(client, 'device', macs, dryRun, { siteId, customHeaders })
        )
    );
}
