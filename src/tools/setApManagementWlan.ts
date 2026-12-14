import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { apManagementWlanPayloadSchema } from '../omadaClient/aps.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const managementWlanSchema = apManagementWlanPayloadSchema.superRefine((value, ctx) => {
    if (value.security === 3 && !value.pskSetting) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['pskSetting'], message: 'WPA-Personal (security 3) needs pskSetting.' });
    }
    if (value.security === 2 && !value.entSetting) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['entSetting'], message: 'WPA-Enterprise (security 2) needs entSetting.' });
    }
});

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
    payload: managementWlanSchema.describe(
        'The whole management SSID: status, name (1-32 characters), security 0 open, 2 WPA-Enterprise (entSetting with radiusProfileId) or 3 WPA-Personal (pskSetting with securityKey, versionPsk, encryptionPsk), broadcast and vlanSetting (mode 0 default or 1 custom). Read getApManagementWlan first and change only what you need.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApManagementWlan' | 'setApManagementWlan'>;

export function registerSetApManagementWlanTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApManagementWlan',
        {
            description:
                'Change the management SSID of an access point that offers one. Clients on it disconnect, and a wrong VLAN or key can cut management over that SSID. Models without it answer -1001 "This device not support modify mgtSsid config" (seen on an EAP610 v3). Defaults to a preview of getApManagementWlan; set dryRun:false to apply once and verify by readback. The PSK is write-only.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApManagementWlan',
            mutationSummary('set-ap-management-wlan', (args) => String(args.apMac)),
            async ({ apMac, payload, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'AP management SSID',
                    read: () => client.getApManagementWlan(apMac, siteId, customHeaders),
                    payload,
                    writeOnly: ['pskSetting'],
                    dryRun,
                    write: () => client.setApManagementWlan(apMac, payload, siteId, customHeaders),
                    warnings: ['Clients on the management SSID disconnect while the AP applies it.'],
                })
        )
    );
}
