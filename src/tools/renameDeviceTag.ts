import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { deviceTagNameSchema } from '../omadaClient/deviceExtras.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { deviceTagSpec } from './deviceTagShared.js';
import { dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    tagId: z.string().trim().min(1).describe('Tag ID from getDeviceTagList.'),
    name: deviceTagNameSchema.describe('New tag name: 1-128 printable ASCII characters, unique in the site.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'renameDeviceTag' | 'getDeviceTagList'>;

export function registerRenameDeviceTagTool(server: McpServer, client: Client): void {
    server.registerTool(
        'renameDeviceTag',
        {
            description:
                'Rename a device tag; devices carrying it keep it under the new name. Defaults to a preview; set dryRun:false to rename once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'renameDeviceTag',
            mutationSummary('rename-device-tag', (args) => String(args.tagId)),
            async ({ tagId, name, siteId, customHeaders, dryRun }) =>
                await runUpdate({
                    spec: deviceTagSpec(client, siteId, customHeaders),
                    id: tagId,
                    payload: { name },
                    dryRun,
                    write: () => client.renameDeviceTag(tagId, name, siteId, customHeaders),
                })
        )
    );
}
