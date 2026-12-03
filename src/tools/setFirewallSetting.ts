import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { firewallSettingSchema } from '../omadaClient/requestSchemas.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary } from './resourceMutationShared.js';
import { runMergedSettings } from './settingsShared.js';

const inputSchema = siteInputSchema.extend({
    payload: firewallSettingSchema
        .partial()
        .strict()
        .refine((value) => Object.keys(value).length > 0, 'At least one firewall setting is required.')
        .describe(
            'Firewall settings to change (official FirewallSetting): connection timeouts in seconds (icmp, other, tcp*, udp*; 1-2097151) and broadcastPing, receiveRedirects, sendRedirects, synCookies. Unlisted settings keep their current values.'
        ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getFirewallSetting' | 'setFirewallSetting'>;

export function registerSetFirewallSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setFirewallSetting',
        {
            description:
                'Change the gateway firewall settings (connection timeouts and broadcast ping, ICMP redirects and SYN cookies). Only the listed settings change; the rest are sent with their current values. Defaults to a preview of the current settings and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setFirewallSetting',
            mutationSummary('set-firewall-setting', (args) => args.siteId ?? 'default-site'),
            async ({ payload, siteId, customHeaders, dryRun }) =>
                await runMergedSettings({
                    label: 'firewall',
                    schema: firewallSettingSchema,
                    read: () => client.getFirewallSetting(siteId, customHeaders),
                    changes: payload,
                    dryRun,
                    write: (merged) => client.setFirewallSetting(merged, siteId, customHeaders),
                    warnings: () => ['Short timeouts drop idle connections; disabling SYN cookies weakens SYN-flood protection.'],
                })
        )
    );
}
