import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { vlanIdsSchema } from '../omadaClient/networkChecks.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({ vlanIds: vlanIdsSchema.describe('VLAN IDs (1-4094).') });

type Client = Pick<OmadaClient, 'checkVlanPortSupport'>;

export function registerCheckVlanPortSupportTool(server: McpServer, client: Client): void {
    server.registerTool(
        'checkVlanPortSupport',
        {
            description: 'Check, per device and port, whether the ports can carry the given VLANs. Nothing is changed.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('checkVlanPortSupport', async ({ vlanIds, siteId, customHeaders }) =>
            toToolResult(await client.checkVlanPortSupport(vlanIds, siteId, customHeaders))
        )
    );
}
