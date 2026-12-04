import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, normalizeMac, type RecordLike, toRecords } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    mac: deviceMacSchema.describe('MAC of the DHCP reservation (getDhcpReservationGrid).'),
    interfaceId: z.string().trim().min(1).optional().describe("LAN network of the new binding; defaults to the reservation's network."),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'exportDhcpReservationToIpMacBinding' | 'getDhcpReservationGrid' | 'getGridIpMacBinding'>;

async function findByMac(read: () => Promise<unknown>, mac: string): Promise<RecordLike | undefined> {
    return toRecords(await read()).find((row) => typeof row.mac === 'string' && normalizeMac(row.mac) === normalizeMac(mac));
}

export function registerExportDhcpReservationToIpMacBindingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'exportDhcpReservationToIpMacBinding',
        {
            description:
                'Create an IP-MAC binding from a DHCP reservation (same MAC and IP). Once IP-MAC binding is enforced, the client can only use that IP. Refused when the MAC already has a binding. Defaults to a preview; set dryRun:false to export once and verify the binding list.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'exportDhcpReservationToIpMacBinding',
            mutationSummary('export-dhcp-reservation-to-ip-mac-binding', (args) => String(args.mac)),
            async ({ mac, interfaceId, siteId, customHeaders, dryRun }) => {
                const target = dashMac(mac);
                const reservation = await findByMac(() => client.getDhcpReservationGrid(1, 1000, siteId, customHeaders), target);
                if (!reservation) throw new Error(`No DHCP reservation for ${target} in this site. No request was sent.`);
                const bindings = (): Promise<unknown> => client.getGridIpMacBinding(1, 1000, siteId, customHeaders);
                const existing = await findByMac(bindings, target);
                if (existing) throw new Error(`${target} already has an IP-MAC binding (${String(existing.ip)}). No request was sent.`);
                const network = interfaceId ?? String(reservation.netId);
                const requested = { mac: target, ip: reservation.ip, interfaceId: network };
                if (dryRun)
                    return {
                        accepted: true,
                        dryRun: true,
                        reservation: { mac: target, ip: reservation.ip, netName: reservation.netName },
                        planned: requested,
                    };
                return await applyAndVerify({
                    label: 'IP-MAC binding',
                    action: 'creation',
                    write: () => client.exportDhcpReservationToIpMacBinding(target, network, siteId, customHeaders),
                    read: async () => await findByMac(bindings, target),
                    requested,
                });
            }
        )
    );
}
