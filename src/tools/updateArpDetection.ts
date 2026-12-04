import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { OmadaClient } from '../omadaClient/index.js';
import { arpPortSchema, impbSchema } from '../omadaClient/switchSecurity.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { IMPB_DESCRIPTION } from './createArpDetection.js';
import { dryRunSchema, findRecord, mutationSummary, runUpdate, toRecords } from './resourceMutationShared.js';
import { entrySpec, portNumbers, refuseUnselectablePorts } from './switchSecurityShared.js';

const inputSchema = siteInputSchema.extend({
    entryId: z.string().trim().min(1).describe('ARP detection entry ID from listArpDetections.'),
    ports: z
        .array(arpPortSchema)
        .optional()
        .describe('The complete new port list: port number and function 0 dynamic ARP inspection, 1 IP source guard, 2 both.'),
    impbs: z.array(impbSchema).optional().describe(`The complete new binding list. ${IMPB_DESCRIPTION}`),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listArpDetections' | 'updateArpDetection'>;

export function registerUpdateArpDetectionTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateArpDetection',
        {
            description:
                'Replace the ports (with their DAI/IP source guard function) or the static IP-MAC-port bindings of a switch ARP detection entry. Uplink and downlink ports are refused before any request. The controller returns port numbers but not their function or the bindings, so only the port numbers are verified. Defaults to a preview; set dryRun:false to apply once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateArpDetection',
            mutationSummary('update-arp-detection', (args) => String(args.entryId)),
            async ({ entryId, ports, impbs, siteId, customHeaders, dryRun }) => {
                if (ports === undefined && impbs === undefined) throw new Error('Send ports, impbs or both. No request was sent.');
                const entry = findRecord(toRecords(await client.listArpDetections(siteId, customHeaders)), entryId);
                const chosen = [...(ports ?? []).map((port) => port.port), ...(impbs ?? []).map((impb) => impb.port.port)];
                if (entry) refuseUnselectablePorts(entry, chosen, 'ARP detection');
                return await runUpdate({
                    spec: { ...entrySpec('ARP detection entry', () => client.listArpDetections(siteId, customHeaders)), writeOnly: ['impbs'] },
                    id: entryId,
                    payload: { ...(ports ? { ports: portNumbers(ports) } : {}), ...(impbs ? { impbs } : {}) },
                    dryRun,
                    write: () =>
                        client.updateArpDetection(entryId, { ...(ports ? { ports } : {}), ...(impbs ? { impbs } : {}) }, siteId, customHeaders),
                });
            }
        )
    );
}
