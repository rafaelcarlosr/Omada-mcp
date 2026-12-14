import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
});

type Client = Pick<OmadaClient, 'getSwitchL3SdmTemplate'>;

export function registerGetSwitchL3SdmTemplateTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchL3SdmTemplate',
        {
            description: 'Get the SDM template a switch runs (curTmplName).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchL3SdmTemplate', async ({ switchMac, siteId, customHeaders }) =>
            toToolResult(await client.getSwitchL3SdmTemplate(dashMac(switchMac), siteId, customHeaders))
        )
    );
}
