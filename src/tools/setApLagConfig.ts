import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { apLagPayloadSchema } from '../omadaClient/aps.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

export const apLagChangeSchema = apLagPayloadSchema.refine(
    (value) => value.enable !== undefined || value.mode !== undefined,
    'Send enable, mode or both.'
);

export const AP_LAG_DESCRIPTION =
    'enable turns uplink aggregation on; mode 0 SRC+DST MAC, 1 DST MAC, 2 SRC MAC. LAG does not apply while a fixed uplink port is chosen.';

type Client = Pick<OmadaClient, 'getApLagConfig' | 'setApLagConfig'>;

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the access point from listDevices.'),
    payload: apLagChangeSchema.describe(AP_LAG_DESCRIPTION),
    dryRun: dryRunSchema,
});

export function registerSetApLagConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApLagConfig',
        {
            description:
                'Turn link aggregation of the uplinks of one dual-uplink access point on or off, or change its hash mode. The switch ports must be aggregated to match, or the AP can lose its uplink. APs that report supportTrunkSetting false are refused before any request. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApLagConfig',
            mutationSummary('set-ap-lag-config', (args) => String(args.apMac)),
            async ({ apMac, payload, siteId, customHeaders, dryRun }) => {
                const read = (): Promise<unknown> => client.getApLagConfig(apMac, siteId, customHeaders);
                const current = await read();
                if (isRecord(current) && current.supportTrunkSetting === false) {
                    throw new Error(`The AP ${apMac} does not support LAG (supportTrunkSetting is false). No request was sent.`);
                }
                return await runSettings({
                    label: 'AP LAG',
                    read,
                    payload,
                    dryRun,
                    write: () => client.setApLagConfig(apMac, payload, siteId, customHeaders),
                    warnings: ['The connected switch ports must be aggregated to match, or the AP can lose its uplink.'],
                });
            }
        )
    );
}
