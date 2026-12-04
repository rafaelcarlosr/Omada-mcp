import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { tagOutboundPayloadSchema } from '../omadaClient/siteExtras.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, type RecordLike } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const itemSchema = tagOutboundPayloadSchema.innerType().shape.tagConfigList.element;
const inputSchema = siteInputSchema.extend({
    classes: z
        .array(itemSchema)
        .min(1)
        .describe(
            'Classes to set: classType (0 others, 1-3 class 1-3), enable, and dscp (a DSCP value such as "46"); other classes keep their settings.'
        ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateTagOutboundTraffic' | 'getQosPolicy'>;

const WARNING = '6.3 refuses an empty list, so a class once added can be disabled but not removed.';

function byClass(value: unknown): Map<number, RecordLike> {
    const list = isRecord(value) && Array.isArray(value.tagConfigList) ? value.tagConfigList.filter(isRecord) : [];
    return new Map(list.map((item) => [Number(item.classType), { enable: item.enable, dscp: item.dscp }]));
}

export function registerSetTagOutboundTrafficTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setTagOutboundTraffic',
        {
            description: `Set gateway outbound DSCP tagging per QoS class; classes left out keep their settings. ${WARNING} Defaults to a preview; set dryRun:false to apply once and verify by readback.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setTagOutboundTraffic',
            mutationSummary('set-tag-outbound-traffic', (args) =>
                (args.classes as { classType: number }[]).map((item) => `class ${item.classType}`).join(', ')
            ),
            async ({ classes, siteId, customHeaders, dryRun }) => {
                const current = byClass(await client.getQosPolicy(siteId, customHeaders));
                for (const item of classes) current.set(item.classType, { enable: item.enable, dscp: item.dscp });
                const payload = tagOutboundPayloadSchema.parse({
                    tagConfigList: [...current].sort(([a], [b]) => a - b).map(([classType, item]) => ({ classType, ...item })),
                });
                const requested = Object.fromEntries(classes.map((item) => [`class${item.classType}`, { enable: item.enable, dscp: item.dscp }]));
                if (dryRun) return { accepted: true, dryRun: true, planned: payload, warnings: [WARNING] };
                const result = await applyAndVerify({
                    label: 'outbound tagging',
                    action: 'update',
                    write: () => client.updateTagOutboundTraffic(payload, siteId, customHeaders),
                    read: async () =>
                        Object.fromEntries(
                            [...byClass(await client.getQosPolicy(siteId, customHeaders))].map(([key, item]) => [`class${key}`, item])
                        ),
                    requested,
                });
                return { ...result, warnings: [WARNING] };
            }
        )
    );
}
