import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { arpDetectionStatusPayloadSchema } from '../omadaClient/switchSecurity.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runSettings } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    payload: arpDetectionStatusPayloadSchema
        .refine(
            (value) => value.arpDetectEnable !== undefined || value.snoopForEntryEnable !== undefined,
            'Send arpDetectEnable, snoopForEntryEnable or both.'
        )
        .describe('arpDetectEnable turns ARP detection on or off for the site; snoopForEntryEnable lets DHCP snooping fill the binding table.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getArpDetectionStatus' | 'setArpDetectionStatus'>;

const WARNING =
    'With ARP detection on, switches drop ARP on the chosen ports from hosts without a valid binding; a host missing from the bindings (or a wrong VLAN) loses connectivity.';

export function registerSetArpDetectionStatusTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setArpDetectionStatus',
        {
            description: `Turn switch ARP detection (dynamic ARP inspection and IP source guard on the ports chosen per switch) on or off for the site. ${WARNING} Review listArpDetections and the bindings first. Defaults to a preview of getArpDetectionStatus; set dryRun:false to apply once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setArpDetectionStatus',
            mutationSummary('set-arp-detection-status', (args) => args.siteId ?? 'default-site'),
            async ({ payload, siteId, customHeaders, dryRun }) =>
                await runSettings({
                    label: 'ARP detection status',
                    read: () => client.getArpDetectionStatus(siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setArpDetectionStatus(payload, siteId, customHeaders),
                    warnings: payload.arpDetectEnable ? [WARNING] : [],
                })
        )
    );
}
