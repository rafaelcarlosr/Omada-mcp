import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runAction, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({ dryRun: dryRunSchema });

type Client = Pick<OmadaClient, 'listDevices' | 'startFirmwareCheck'>;

export function registerStartFirmwareCheckTool(server: McpServer, client: Client): void {
    server.registerTool(
        'startFirmwareCheck',
        {
            description:
                'Ask the cloud for the latest firmware of every device in the site. Nothing is downloaded or upgraded; the result (applied.taskId) is read with getFirmwareCheckTask. Defaults to a preview of the device count; set dryRun:false to start the check once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'startFirmwareCheck',
            mutationSummary('start-firmware-check', (args) => args.siteId ?? 'default-site'),
            async ({ siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'latest-firmware check',
                    dryRun,
                    preflight: async () => ({ deviceCount: toRecords(await client.listDevices(siteId, customHeaders)).length }),
                    write: () => client.startFirmwareCheck(siteId, customHeaders),
                })
        )
    );
}
