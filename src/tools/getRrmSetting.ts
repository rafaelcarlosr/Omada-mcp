import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getRrmSetting'>;

export function registerGetRrmSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getRrmSetting',
        {
            description:
                'Get the automatic WLAN optimization (RRM) setting of the site: mode (0 disabled, 1 adaptive) and the optional time range it runs in.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getRrmSetting', async ({ siteId, customHeaders }) => toToolResult(await client.getRrmSetting(siteId, customHeaders)))
    );
}
