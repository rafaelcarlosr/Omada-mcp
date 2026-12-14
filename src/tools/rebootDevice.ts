import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, pick, requireByMac, runAction } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('MAC address of an adopted device from listDevices.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDevices' | 'rebootDevice'>;

export function registerRebootDeviceTool(server: McpServer, client: Client): void {
    server.registerTool(
        'rebootDevice',
        {
            description:
                'Reboot one adopted gateway, switch or AP. The device must be in the site device list. Everything behind it loses connectivity until it is back (in the lab an EAP610 took about 3.5 minutes to reconnect, an SG2008P about 2.5, and APs it powers over PoE restart with it). The reboot has no readable end state: listDevices shows detailStatus 13 while it restarts, then 14 (connected) with a reset uptime. Defaults to a preview of the target; set dryRun:false to send once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'rebootDevice',
            mutationSummary('reboot-device', (args) => String(args.deviceMac)),
            async ({ deviceMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'reboot',
                    dryRun,
                    preflight: async () =>
                        pick(requireByMac(await client.listDevices(siteId, customHeaders), deviceMac, 'device'), [
                            'mac',
                            'name',
                            'type',
                            'model',
                            'status',
                            'uptime',
                        ]),
                    write: () => client.rebootDevice(deviceMac, siteId, customHeaders),
                    warnings: ['Clients and devices behind this device lose connectivity until it finishes booting.'],
                })
        )
    );
}
