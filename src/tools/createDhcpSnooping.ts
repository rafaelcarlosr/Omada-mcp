import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { entryForSwitch, entrySpec, portNumbers, requireSelectablePorts } from './switchSecurityShared.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC from listDhcpSnoopingSwitches.'),
    ports: z
        .array(z.number().int().min(1))
        .min(1)
        .describe('Port numbers DHCP snooping applies to. Uplink and downlink ports (unSelectedablePorts) are refused.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createDhcpSnooping' | 'listDhcpSnooping' | 'listDhcpSnoopingSwitches'>;

export function registerCreateDhcpSnoopingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createDhcpSnooping',
        {
            description:
                'Add the DHCP snooping entry of one switch: the ports it applies to. It takes effect only while setDhcpSnoopingStatus is on. Each switch has one entry; change an existing one with updateDhcpSnooping. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createDhcpSnooping',
            mutationSummary('create-dhcp-snooping', (args) => String(args.switchMac)),
            async ({ switchMac, ports, siteId, customHeaders, dryRun }) => {
                const mac = dashMac(switchMac);
                const existing = entryForSwitch(await client.listDhcpSnooping(siteId, customHeaders), mac);
                if (existing) {
                    throw new Error(
                        `Switch ${mac} already has a DHCP snooping entry (${String(existing.id)}); use updateDhcpSnooping. No request was sent.`
                    );
                }
                requireSelectablePorts(await client.listDhcpSnoopingSwitches(siteId, customHeaders), mac, ports, 'DHCP snooping');
                return await runCreate({
                    spec: entrySpec('DHCP snooping entry', () => client.listDhcpSnooping(siteId, customHeaders)),
                    payload: { mac, ports: portNumbers(ports.map((port) => ({ port }))) },
                    dryRun,
                    write: () => client.createDhcpSnooping({ switchMac: mac, ports: ports.map((port) => ({ port })) }, siteId, customHeaders),
                });
            }
        )
    );
}
