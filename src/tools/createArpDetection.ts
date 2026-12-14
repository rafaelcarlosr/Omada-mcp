import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { OmadaClient } from '../omadaClient/index.js';
import { impbSchema } from '../omadaClient/switchSecurity.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { entryForSwitch, entrySpec, requireSelectablePorts } from './switchSecurityShared.js';

export const IMPB_DESCRIPTION =
    'Static IP-MAC-port bindings: port {port}, IPv4 ip, client mac, vlan (one the port carries, from getArpDetectionPortVlans; others are refused with -39828) and optional clientName. The controller does not return bindings, so they are not verified.';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC from listArpDetectionSwitches.'),
    impbs: z.array(impbSchema).default([]).describe(IMPB_DESCRIPTION),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createArpDetection' | 'listArpDetections' | 'listArpDetectionSwitches'>;

export function registerCreateArpDetectionTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createArpDetection',
        {
            description:
                'Add the ARP detection entry of one switch, optionally with static IP-MAC-port bindings. 6.3 refuses ports at creation (-39837), so choose the ports afterwards with updateArpDetection. It takes effect only while setArpDetectionStatus is on. Defaults to a preview; set dryRun:false to create once and verify the entry by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createArpDetection',
            mutationSummary('create-arp-detection', (args) => String(args.switchMac)),
            async ({ switchMac, impbs, siteId, customHeaders, dryRun }) => {
                const mac = dashMac(switchMac);
                const existing = entryForSwitch(await client.listArpDetections(siteId, customHeaders), mac);
                if (existing) {
                    throw new Error(
                        `Switch ${mac} already has an ARP detection entry (${String(existing.id)}); use updateArpDetection. No request was sent.`
                    );
                }
                requireSelectablePorts(
                    await client.listArpDetectionSwitches(siteId, customHeaders),
                    mac,
                    impbs.map((impb) => impb.port.port),
                    'ARP detection'
                );
                return await runCreate({
                    spec: { ...entrySpec('ARP detection entry', () => client.listArpDetections(siteId, customHeaders)), writeOnly: ['impbs'] },
                    payload: { mac, ...(impbs.length ? { impbs } : {}) },
                    dryRun,
                    write: () => client.createArpDetection({ switchMac: mac, impbs }, siteId, customHeaders),
                });
            }
        )
    );
}
