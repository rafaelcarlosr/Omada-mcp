import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { deviceRememberSchema } from '../omadaClient/deviceExtras.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMac: deviceMacSchema.describe('Device MAC (AA-BB-CC-DD-EE-FF).'),
    remember: deviceRememberSchema.describe('0 off, 1 on, 2 follow the site setting (getSiteRememberSetting).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getDeviceRememberConfig' | 'setDeviceRememberConfig'>;

export function registerSetDeviceRememberConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setDeviceRememberConfig',
        {
            description:
                "Set a device's remember setting, which overrides the site's remember-device setting for that device. Only 0, 1 and 2 are sent (6.3 stores any other number). Defaults to a preview; set dryRun:false to apply once and verify by readback.",
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setDeviceRememberConfig',
            mutationSummary('set-device-remember', (args) => String(args.deviceMac)),
            async ({ deviceMac, remember, siteId, customHeaders, dryRun }) => {
                const mac = dashMac(deviceMac);
                return await runSettings({
                    label: 'device remember',
                    read: () => client.getDeviceRememberConfig(mac, siteId, customHeaders),
                    payload: { remember },
                    dryRun,
                    write: () => client.setDeviceRememberConfig(mac, remember, siteId, customHeaders),
                });
            }
        )
    );
}
