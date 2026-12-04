import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { toToolResult, wrapToolHandler } from '../server/common.js';
import { controllerInputSchema } from './siteAdminShared.js';

type Client = Pick<OmadaClient, 'getLicenseAutoActive'>;

export function registerGetLicenseAutoActiveTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getLicenseAutoActive',
        {
            description: 'Get whether the controller activates licenses on new devices automatically.',
            inputSchema: controllerInputSchema.shape,
        },
        wrapToolHandler('getLicenseAutoActive', async ({ customHeaders }) => toToolResult(await client.getLicenseAutoActive(customHeaders)))
    );
}
