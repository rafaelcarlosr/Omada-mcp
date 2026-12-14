import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, recordId, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    order: z
        .array(z.string().trim().min(1))
        .min(1)
        .refine((ids) => new Set(ids).size === ids.length, 'Rule IDs must be unique.')
        .describe('Every switch QoS rule ID from listSwitchQosRules, in the new evaluation order (first is checked first).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listSwitchQosRules' | 'reorderSwitchQosRules'>;

export function registerReorderSwitchQosRulesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'reorderSwitchQosRules',
        {
            description:
                'Change the evaluation order of the switch QoS rules; the first matching rule decides the queue. Send every rule ID once, in the new order. Defaults to a preview of the current and new order; set dryRun:false to apply once and verify the order by reading the rules back.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'reorderSwitchQosRules',
            mutationSummary('reorder-switch-qos-rules', (args) => `${(args.order as string[]).length} rules`),
            async ({ order, siteId, customHeaders, dryRun }) => {
                const readOrder = async (): Promise<string[]> =>
                    toRecords(await client.listSwitchQosRules(siteId, customHeaders))
                        .sort((a, b) => Number(a.index) - Number(b.index))
                        .map((rule) => recordId(rule) ?? '');
                const current = await readOrder();
                const unknown = order.filter((id) => !current.includes(id));
                const missing = current.filter((id) => !order.includes(id));
                if (unknown.length || missing.length) {
                    const parts = [unknown.length ? `unknown: ${unknown.join(', ')}` : '', missing.length ? `missing: ${missing.join(', ')}` : ''];
                    throw new Error(`Send every current rule ID once (${parts.filter(Boolean).join('; ')}). No request was sent.`);
                }
                if (dryRun) return { accepted: true, dryRun: true, before: current, planned: order, alreadyMatches: current.join() === order.join() };
                if (current.join() === order.join())
                    return { noOp: true, writeAcknowledged: false, verification: { status: 'verified', attempts: 0, differences: [] } };
                const indexes = Object.fromEntries(order.map((id, position) => [id, position + 1]));
                return await applyAndVerify({
                    label: 'switch QoS rule order',
                    action: 'update',
                    write: () => client.reorderSwitchQosRules(indexes, siteId, customHeaders),
                    read: async () => ({ order: await readOrder() }),
                    requested: { order },
                });
            }
        )
    );
}
