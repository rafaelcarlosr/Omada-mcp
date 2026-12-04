import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    forImport: z.boolean().default(false).describe('List the switches for importing CLI variables instead of those a new configuration can target.'),
});

type Client = Pick<OmadaClient, 'listCliDevices' | 'listCliImportDevices'>;

export function registerListCliDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listCliDevices',
        {
            description:
                'List the switches a CLI configuration can target (or, with forImport, whose CLI variables can be imported), with model, IP, status and CLI support.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listCliDevices', async ({ forImport, siteId, customHeaders }) => {
            if (forImport) return toToolResult(await client.listCliImportDevices(siteId, customHeaders));
            return toToolResult(await client.listCliDevices(siteId, customHeaders));
        })
    );
}
