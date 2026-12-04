import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { createVlansPayloadSchema, expandVlanList } from '../omadaClient/switchProfiles.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, type RecordLike, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    payload: createVlansPayloadSchema.describe(
        'Batch VLANs (official Create VLANs). name prefixes each network (<name>_<vlan>); vlans like "200,300-302" without spaces (2-4094, at most 100); igmpSnoopEnable required; application 0 gateway and switch, 1 switch only.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createVlanNetworks' | 'listVlanPurposeNetworks'>;

const WARNING =
    'Each VLAN becomes a network carried by switch profiles that allow all networks (the built-in All profile), on every port using them, uplinks included.';

async function vlanNetworks(client: Client, siteId: string | undefined, h: Parameters<Client['listVlanPurposeNetworks']>[2]): Promise<RecordLike[]> {
    return toRecords(await client.listVlanPurposeNetworks({ page: 1, pageSize: 1000 }, siteId, h));
}

export function registerCreateVlanNetworksTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createVlanNetworks',
        {
            description: `Create one VLAN-only network (with its switch profile) per VLAN in a list, named <name>_<vlan>. VLANs already used by a VLAN network are refused. ${WARNING} Defaults to a preview; set dryRun:false to create once and verify each network.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createVlanNetworks',
            mutationSummary('create-vlan-networks', (args) => String((args.payload as { vlans?: unknown } | undefined)?.vlans ?? '')),
            async ({ payload, siteId, customHeaders, dryRun }) => {
                const vlans = expandVlanList(payload.vlans);
                const existing = await vlanNetworks(client, siteId, customHeaders);
                const taken = vlans.filter((vlan) => existing.some((row) => row.vlan === vlan));
                if (taken.length) throw new Error(`VLAN ${taken.join(', ')} already has a VLAN network. No request was sent.`);
                const requested = Object.fromEntries(vlans.map((vlan) => [String(vlan), `${payload.name}_${vlan}`]));
                if (dryRun) return { accepted: true, dryRun: true, planned: requested, warnings: [WARNING] };
                const result = await applyAndVerify({
                    label: 'VLAN networks',
                    action: 'creation',
                    write: () => client.createVlanNetworks(payload, siteId, customHeaders),
                    read: async () => {
                        const rows = await vlanNetworks(client, siteId, customHeaders);
                        return Object.fromEntries(vlans.map((vlan) => [String(vlan), rows.find((row) => row.vlan === vlan)?.name]));
                    },
                    requested,
                });
                return { ...result, warnings: [WARNING] };
            }
        )
    );
}
