import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { OmadaClient } from '../omadaClient/index.js';
import { lanNetworkCheckSchema } from '../omadaClient/networkChecks.js';
import { OmadaApiError } from '../omadaClient/request.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    networkId: z.string().trim().min(1).optional().describe('Existing LAN network ID to check a change to; leave out to check a new network.'),
    payload: lanNetworkCheckSchema.describe(
        'Proposed network (official LanNetworkOpenApiV3VO): name, igmpSnoopEnable and deviceType (DHCP server: 0 external, 1 gateway, 2 switch, 3 none) are required; vlanType 0 with vlan or 1 with vlans.'
    ),
});

type Client = Pick<OmadaClient, 'checkNewLanNetwork' | 'checkLanNetworkChange'>;

export function registerCheckLanNetworkTool(server: McpServer, client: Client): void {
    server.registerTool(
        'checkLanNetwork',
        {
            description:
                'Validate a new LAN network, or a change to one, without saving it: answers valid with the controller-normalized network, or the error the controller would give (for example -33500 name in use, -34517 VLAN in use). Nothing is changed.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('checkLanNetwork', async ({ networkId, payload, siteId, customHeaders }) => {
            try {
                const network = networkId
                    ? await client.checkLanNetworkChange(networkId, payload, siteId, customHeaders)
                    : await client.checkNewLanNetwork(payload, siteId, customHeaders);
                return toToolResult({ valid: true, network });
            } catch (error) {
                if (error instanceof OmadaApiError) return toToolResult({ valid: false, errorCode: error.errorCode, message: error.message });
                throw error;
            }
        })
    );
}
