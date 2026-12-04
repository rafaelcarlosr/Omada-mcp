import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { cliTypeInputSchema } from './cliConfigShared.js';

const inputSchema = siteInputSchema.extend({
    cliType: cliTypeInputSchema,
    configId: z.string().trim().min(1).describe('CLI configuration ID (listCliConfigs).'),
});

type Client = Pick<OmadaClient, 'getCliConfig'>;

export function registerGetCliConfigTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getCliConfig',
        {
            description: 'Get one switch CLI configuration with its commands, status and targets.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getCliConfig', async ({ cliType, configId, siteId, customHeaders }) =>
            toToolResult(await client.getCliConfig(cliType, configId, siteId, customHeaders))
        )
    );
}
