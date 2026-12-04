import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { apsPortConfigPayloadSchema } from '../omadaClient/aps.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { runApBatch } from './apBatchShared.js';
import { dryRunSchema, mutationSummary } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const portChangeSchema = apsPortConfigPayloadSchema.omit({ apMacList: true }).superRefine((value, ctx) => {
    if (value.custom && !(value.tagged || value.untagged || value.taggedNetworkId?.length || value.untaggedNetworkId?.length)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['custom'], message: 'custom true needs tagged/untagged VLANs or their network IDs.' });
    }
    if (value.localVlanEnable && value.localVlanId === undefined && value.localVlanNetworkId === undefined) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['localVlanId'], message: 'localVlanEnable needs localVlanId or localVlanNetworkId.' });
    }
});

const inputSchema = siteInputSchema.extend({
    apMacs: z
        .array(deviceMacSchema)
        .min(1)
        .max(100)
        .describe('MAC addresses of wall-plate or desktop access points with LAN ports, from listDevices.'),
    payload: portChangeSchema.describe(
        'lanPortList: the port ids to change (from listApPortVlans); then name, status, localVlanEnable with localVlanId or localVlanNetworkId, poeOutEnable, custom VLANs (tagged/untagged or their network IDs), bandwidthControlEnable with ingressRateLimit/egressRateLimit (1-10240).'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listApPortVlans' | 'setApsPortConfig'>;

export function registerSetApsPortConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setApsPortConfig',
        {
            description:
                "Configure the same LAN ports on several access points with downlink ports in one request: port status, VLAN, PoE out and rate limits. Devices on those ports can lose their link or move VLAN. The controller refuses the whole request when one AP has no downlink port (-39759). There is no per-port readback route, so the result reports what the controller accepted. Defaults to a preview of each AP's listApPortVlans; set dryRun:false to apply once.",
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setApsPortConfig',
            mutationSummary('set-aps-port-config', (args) => `${(args.apMacs as string[]).length} APs`),
            async ({ apMacs, payload, siteId, customHeaders, dryRun }) => {
                const macs = apMacs.map(dashMac);
                // Preview evidence only: the port VLAN list does not carry every field this route sets.
                const before = dryRun
                    ? Object.fromEntries(
                          await Promise.all(macs.map(async (mac) => [mac, await client.listApPortVlans(mac, siteId, customHeaders)] as const))
                      )
                    : undefined;
                const result = await runApBatch({
                    label: 'AP LAN port',
                    macs,
                    planned: payload,
                    dryRun,
                    write: () => client.setApsPortConfig({ ...payload, apMacList: macs }, siteId, customHeaders),
                    warnings: ['Devices on the changed ports can lose their link or move to another VLAN.'],
                });
                return before ? { ...result, before } : result;
            }
        )
    );
}
