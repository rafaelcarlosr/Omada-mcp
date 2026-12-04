import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    apMac: deviceMacSchema.describe('MAC address of the mesh access point from listDevices.'),
});

type Client = Pick<OmadaClient, 'listApMeshCandidateParents'>;

export function registerListApMeshCandidateParentsTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listApMeshCandidateParents',
        {
            description:
                'List the APs a mesh AP could use as its uplink parent: link status, hop count, children already attached, whether the controller recommends it, and the channel and RSSI per band. An AP with no candidate answers -39321 (seen on a wired EAP610).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listApMeshCandidateParents', async ({ apMac, siteId, customHeaders }) =>
            toToolResult(await client.listApMeshCandidateParents(apMac, siteId, customHeaders))
        )
    );
}
