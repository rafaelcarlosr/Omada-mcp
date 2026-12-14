import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { deviceTagNameSchema } from '../omadaClient/deviceExtras.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { deviceTagSpec } from './deviceTagShared.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    name: deviceTagNameSchema.describe('Tag name: 1-128 printable ASCII characters, unique in the site.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createDeviceTag' | 'getDeviceTagList'>;

export function registerCreateDeviceTagTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createDeviceTag',
        {
            description:
                'Create a device tag in a site; attach it to devices with setDeviceTags. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createDeviceTag',
            mutationSummary('create-device-tag', (args) => String(args.name)),
            async ({ name, siteId, customHeaders, dryRun }) =>
                await runCreate({
                    spec: deviceTagSpec(client, siteId, customHeaders),
                    payload: { name },
                    dryRun,
                    write: () => client.createDeviceTag(name, siteId, customHeaders),
                })
        )
    );
}
