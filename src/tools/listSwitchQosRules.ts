import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    searchKey: z.string().trim().min(1).optional().describe('Only rules whose name matches.'),
});

type Client = Pick<OmadaClient, 'listSwitchQosRules'>;

export function registerListSwitchQosRulesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listSwitchQosRules',
        {
            description:
                'List the site switch QoS rules in evaluation order (index 1 first): type (0 network, 1 port, 2 custom), queue, DSCP remark, and the switches, ports and LAGs each one binds to.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listSwitchQosRules', async ({ siteId, customHeaders, searchKey }) =>
            toToolResult(await client.listSwitchQosRules(siteId, customHeaders, searchKey))
        )
    );
}
