import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const search = (field: string) => z.string().trim().min(1).optional().describe(`Fuzzy match on ${field}.`);

const inputSchema = siteInputSchema.extend({
    grouped: z.boolean().describe('true: devices already in a bridge group; false: devices not yet grouped.'),
    ...createPaginationSchema(),
    searchMacs: search('MAC'),
    searchNames: search('name'),
    searchModels: search('model'),
    searchSns: search('serial number'),
    tagId: z.string().trim().min(1).optional().describe('Only devices with this tag (getDeviceTagList).'),
});

type Client = Pick<OmadaClient, 'listBridgeGroupedDevices' | 'listBridgeUngroupedDevices'>;

export function registerListBridgeGroupDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listBridgeGroupDevices',
        {
            description:
                'List devices for bridge groups, one page at a time: those already grouped (grouped:true, with stackData and mlagData) or still ungrouped (grouped:false).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler(
            'listBridgeGroupDevices',
            async ({ grouped, page, pageSize, searchMacs, searchNames, searchModels, searchSns, tagId, siteId, customHeaders }) => {
                const query = { page, pageSize, searchMacs, searchNames, searchModels, searchSns, tagId };
                if (grouped) return toToolResult(await client.listBridgeGroupedDevices(query, siteId, customHeaders));
                return toToolResult(await client.listBridgeUngroupedDevices(query, siteId, customHeaders));
            }
        )
    );
}
