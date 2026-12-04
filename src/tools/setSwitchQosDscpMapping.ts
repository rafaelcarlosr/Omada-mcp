import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchQosDscpMappingPayloadSchema } from '../omadaClient/switchQos.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, type RecordLike, runSettings } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    payload: switchQosDscpMappingPayloadSchema.describe(
        'mapping: for each queue "0" to "7", the DSCP values (0-63) it takes; every value must appear in exactly one queue. Read getSwitchQosDscpMapping and move only the values you need.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getSwitchQosDscpMapping' | 'setSwitchQosDscpMapping'>;

/** DSCP lists sorted per queue, so the comparison ignores the order the controller returns them in; non-records pass through so runSettings refuses them. */
function sorted(value: unknown): unknown {
    if (!isRecord(value)) return value;
    const mapping = isRecord(value.mapping) ? value.mapping : {};
    return {
        mapping: Object.fromEntries(
            Object.entries(mapping).map(([queue, list]) => [queue, Array.isArray(list) ? [...list].map(Number).sort((a, b) => a - b) : list])
        ),
    };
}

export function registerSetSwitchQosDscpMappingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setSwitchQosDscpMapping',
        {
            description:
                'Change which queue each DSCP value lands in on the site switches. The controller needs all eight queues (it refuses fewer with "size must be between 8 and 8"); this tool also checks that every DSCP value 0-63 is mapped exactly once. Traffic priorities change on every switch. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setSwitchQosDscpMapping',
            mutationSummary('set-switch-qos-dscp-mapping', (args) => args.siteId ?? 'default-site'),
            async ({ payload, siteId, customHeaders, dryRun }) => {
                const body = sorted(payload) as typeof payload & RecordLike;
                return await runSettings({
                    label: 'switch QoS DSCP mapping',
                    read: async () => sorted(await client.getSwitchQosDscpMapping(siteId, customHeaders)),
                    payload: body,
                    dryRun,
                    write: () => client.setSwitchQosDscpMapping(body, siteId, customHeaders),
                    warnings: ['Traffic priorities change on every switch in the site.'],
                });
            }
        )
    );
}
