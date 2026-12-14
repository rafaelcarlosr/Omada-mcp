import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

type Client = Pick<OmadaClient, 'getSiteSettingUsage'>;

export function registerGetSiteSettingUsageTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSiteSettingUsage',
        {
            description:
                'Show which features the site has configured (virtual WAN, VPNs, WireGuard, SSL VPN, QoS, IPS/IDS, IP-MAC binding, MAC filter, DNS cache...), one boolean each.',
            inputSchema: siteInputSchema.shape,
        },
        wrapToolHandler('getSiteSettingUsage', async ({ siteId, customHeaders }) =>
            toToolResult(await client.getSiteSettingUsage(siteId, customHeaders))
        )
    );
}
