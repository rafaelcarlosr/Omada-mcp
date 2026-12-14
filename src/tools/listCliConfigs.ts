import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { createPaginationSchema } from '../utils/pagination-schema.js';
import { cliTypeInputSchema } from './cliConfigShared.js';

const inputSchema = siteInputSchema.extend({ cliType: cliTypeInputSchema, ...createPaginationSchema() });

type Client = Pick<OmadaClient, 'listCliConfigs'>;

export function registerListCliConfigsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listCliConfigs',
        {
            description:
                'List switch CLI configurations of one type, one page at a time: name, description, status (0 active, 1 inactive), whether it can be applied, and the devices or model it targets.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listCliConfigs', async ({ cliType, page, pageSize, siteId, customHeaders }) =>
            toToolResult(await client.listCliConfigs(cliType, page, pageSize, siteId, customHeaders))
        )
    );
}
