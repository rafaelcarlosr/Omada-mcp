import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { deviceTagNames, deviceTagSpec } from './deviceTagShared.js';
import { dryRunSchema, findRecord, mutationSummary, runDelete, toRecords } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    tagId: z.string().trim().min(1).describe('Tag ID from getDeviceTagList.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteDeviceTag' | 'getDeviceTagList' | 'listDevices'>;

export function registerDeleteDeviceTagTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteDeviceTag',
        {
            description:
                'Delete a device tag; every device carrying it loses the tag (the preview lists them). Defaults to a preview; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteDeviceTag',
            mutationSummary('delete-device-tag', (args) => String(args.tagId)),
            async ({ tagId, siteId, customHeaders, dryRun }) => {
                const tag = findRecord(toRecords(await client.getDeviceTagList(siteId, customHeaders)), tagId, ['tagId']);
                const tagged =
                    tag === undefined
                        ? []
                        : toRecords(await client.listDevices(siteId, customHeaders))
                              .filter((device) => deviceTagNames(device).includes(String(tag.name)))
                              .map((device) => String(device.mac));
                return await runDelete({
                    spec: deviceTagSpec(client, siteId, customHeaders),
                    id: tagId,
                    dryRun,
                    write: () => client.deleteDeviceTag(tagId, siteId, customHeaders),
                    warnings: tagged.length ? [`These devices lose the tag: ${tagged.join(', ')}.`] : [],
                });
            }
        )
    );
}
