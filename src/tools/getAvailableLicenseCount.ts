import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import { licenseCategorySchema } from '../omadaClient/controllerSettings.js';
import type { OmadaClient } from '../omadaClient/index.js';
import { toToolResult, wrapToolHandler } from '../server/common.js';
import { controllerInputSchema } from './siteAdminShared.js';

const inputSchema = controllerInputSchema.extend({
    category: licenseCategorySchema.describe('Device category: basic, ap, l2Switch, l3Switch or gateway.'),
});

type Client = Pick<OmadaClient, 'getAvailableLicenseCount'>;

export function registerGetAvailableLicenseCountTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getAvailableLicenseCount',
        {
            description: 'Get how many unused licenses the controller has for one device category (a controller without cloud licenses answers {}).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getAvailableLicenseCount', async ({ category, customHeaders }) =>
            toToolResult(await client.getAvailableLicenseCount(category, customHeaders))
        )
    );
}
