import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema;

type Client = Pick<OmadaClient, 'checkRadsecUnsupportedDevices'>;

export function registerCheckRadsecUnsupportedDevicesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'checkRadsecUnsupportedDevices',
        {
            description: 'Check whether the site has devices that cannot run RadSec (RADIUS over TLS); exist true means at least one cannot.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('checkRadsecUnsupportedDevices', async ({ siteId, customHeaders }) =>
            toToolResult(await client.checkRadsecUnsupportedDevices(siteId, customHeaders))
        )
    );
}
