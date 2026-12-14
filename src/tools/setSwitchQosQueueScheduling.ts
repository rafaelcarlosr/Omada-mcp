import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchQosQueueSchedulingPayloadSchema } from '../omadaClient/switchQos.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, type RecordLike, runSettings } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    payload: switchQosQueueSchedulingPayloadSchema.describe(
        'The scheduler from getSwitchQosQueueScheduling (id, name, types, buildIn) with mapping: all eight queues, each with type and weight. Change only the weights or types you need.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getSwitchQosQueueScheduling' | 'setSwitchQosQueueScheduling'>;

/** Queues sorted by number; anything that is not a record passes through so runSettings refuses it. */
function byQueue(value: unknown): unknown {
    if (!isRecord(value)) return value;
    const mapping = Array.isArray(value.mapping)
        ? [...value.mapping].filter(isRecord).sort((a, b) => Number(a.queue) - Number(b.queue))
        : value.mapping;
    return { ...value, mapping };
}

export function registerSetSwitchQosQueueSchedulingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setSwitchQosQueueScheduling',
        {
            description:
                'Change the switch QoS queue scheduler: the scheduling type and weight of each queue 0-7 (all eight are required). Bandwidth shares between queues change on every switch. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setSwitchQosQueueScheduling',
            mutationSummary('set-switch-qos-queue-scheduling', (args) => args.siteId ?? 'default-site'),
            async ({ payload, siteId, customHeaders, dryRun }) => {
                const body = byQueue(payload) as typeof payload & RecordLike;
                return await runSettings({
                    label: 'switch QoS queue scheduling',
                    read: async () => byQueue(await client.getSwitchQosQueueScheduling(siteId, customHeaders)),
                    payload: body,
                    dryRun,
                    write: () => client.setSwitchQosQueueScheduling(body, siteId, customHeaders),
                    warnings: ['Bandwidth shares between queues change on every switch in the site.'],
                });
            }
        )
    );
}
