import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { customHeadersSchema, toToolResult, wrapToolHandler } from '../server/common.js';
import { isRecord } from './settingSections.js';

const inputSchema = z.object({
    model: z.string().trim().min(1).optional().describe('Only models whose name contains this text, such as "SG2008P".'),
    customHeaders: customHeadersSchema,
});

type Client = Pick<OmadaClient, 'getSwitchPortLayouts'>;

export function registerGetSwitchPortLayoutsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getSwitchPortLayouts',
        {
            description:
                'Get the front-panel port layout (rows of port number, type and combo flag) of the switch models with a non-standard layout (18 on 6.3; models not listed use the plain numbering), or only of models matching model. Controller-wide.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getSwitchPortLayouts', async ({ model, customHeaders }) => {
            const result = await client.getSwitchPortLayouts(customHeaders);
            if (!model || !isRecord(result) || !isRecord(result.oswPortLayoutMap)) return toToolResult(result);
            const wanted = model.toLowerCase();
            const layouts = Object.fromEntries(Object.entries(result.oswPortLayoutMap).filter(([name]) => name.toLowerCase().includes(wanted)));
            return toToolResult({ ...result, oswPortLayoutMap: layouts });
        })
    );
}
