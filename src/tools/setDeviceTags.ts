import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { readDeviceTags } from './deviceTagShared.js';
import { applyAndVerify, dryRunSchema, findRecord, mutationSummary, toRecords } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    deviceMacs: z.array(deviceMacSchema).min(1).describe('Devices to tag (AA-BB-CC-DD-EE-FF).'),
    tagIds: z
        .array(z.string().trim().min(1))
        .min(1)
        .describe('The complete tag set each device gets (getDeviceTagList); tags not listed are removed. The controller refuses an empty set.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'setDeviceTags' | 'getDeviceTagList' | 'listDevices'>;

export function registerSetDeviceTagsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setDeviceTags',
        {
            description:
                "Replace the tags of chosen devices with the given tag set (the controller refuses an empty set; delete a tag to take it off every device). Defaults to a preview of each device's current tags; set dryRun:false to apply once and verify by reading the device list back.",
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setDeviceTags',
            mutationSummary('set-device-tags', (args) => (args.deviceMacs as string[]).join(', ')),
            async ({ deviceMacs, tagIds, siteId, customHeaders, dryRun }) => {
                const macs = [...new Set(deviceMacs.map(dashMac))];
                const ids = [...new Set(tagIds)];
                const tags = toRecords(await client.getDeviceTagList(siteId, customHeaders));
                const missingTags = ids.filter((id) => !findRecord(tags, id, ['tagId']));
                if (missingTags.length) throw new Error(`No device tag with id ${missingTags.join(', ')} exists in this site. No request was sent.`);
                const names = ids.map((id) => String(findRecord(tags, id, ['tagId'])?.name)).sort();
                const before = await readDeviceTags(client, macs, siteId, customHeaders);
                const missingDevices = macs.filter((mac) => before[mac] === undefined);
                if (missingDevices.length) throw new Error(`No device ${missingDevices.join(', ')} in this site. No request was sent.`);
                const planned = Object.fromEntries(macs.map((mac) => [mac, names]));
                if (dryRun) return { accepted: true, dryRun: true, before, planned };
                return await applyAndVerify({
                    label: 'device tags',
                    action: 'update',
                    write: () => client.setDeviceTags({ macs, tagIds: ids }, siteId, customHeaders),
                    read: async () => await readDeviceTags(client, macs, siteId, customHeaders),
                    requested: planned,
                });
            }
        )
    );
}
