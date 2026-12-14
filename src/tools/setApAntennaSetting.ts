import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { apAntennaPayloadSchema } from '../omadaClient/aps.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const antennaChangeSchema = apAntennaPayloadSchema.refine(
    (value) => Object.values(value).some((field) => field !== undefined),
    'Send antMode or at least one band setting.'
);

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
    payload: antennaChangeSchema.describe(
        'antMode 0 auto, 1 built-in, 2 omni, 3 custom; with 3, antSetting2g/5g/5g2/6g each take antMode (0 auto, 1 built-in, 2 omni) and antGain within the customGainLimit getApAntennaSetting reports.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApAntennaSetting' | 'setApAntennaSetting'>;

export function registerSetApAntennaSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApAntennaSetting',
        {
            description:
                'Change the antenna mode and gain of an access point with switchable antennas (built-in or external omni). A wrong gain changes the transmit power the AP may legally use. APs without the option answer -44205 on read and write. Defaults to a preview of getApAntennaSetting; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApAntennaSetting',
            mutationSummary('set-ap-antenna-setting', (args) => String(args.apMac)),
            async ({ apMac, payload, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'AP antenna',
                    read: () => client.getApAntennaSetting(apMac, siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setApAntennaSetting(apMac, payload, siteId, customHeaders),
                    warnings: ['The AP re-provisions its radios; wireless clients can briefly disconnect.'],
                })
        )
    );
}
