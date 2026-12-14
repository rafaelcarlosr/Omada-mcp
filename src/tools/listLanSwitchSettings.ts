import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';

const inputSchema = siteInputSchema.extend({
    ...createPaginationSchema(),
});

type Client = Pick<OmadaClient, 'listLanSwitchSettings'>;

export function registerListLanSwitchSettingsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listLanSwitchSettings',
        {
            description: 'List, per switch, which ports use each port profile, one page at a time.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listLanSwitchSettings', async ({ page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listLanSwitchSettings(page, pageSize, siteId, customHeaders))
        )
    );
}
