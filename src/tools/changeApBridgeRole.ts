import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { NOT_BRIDGE_NOTE } from './apBridgeShared.js';
import { dryRunSchema, mutationSummary, normalizeMac, runAction } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    mainMac: deviceMacSchema.describe('MAC address of the current main AP of the bridge group, from getApBridgeInfo.'),
    clientMac: deviceMacSchema.describe('MAC address of the client AP that becomes the main AP, from getApBridgeInfo.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'getApBridgeInfo' | 'changeApBridgeRole'>;

export function registerChangeApBridgeRoleTool(server: McpServer, client: Client): void {
    server.registerTool(
        'changeApBridgeRole',
        {
            description: `Swap the roles of a point-to-point bridge pair: the client AP becomes the main AP and the main AP its client. The bridge link drops while both re-provision. ${NOT_BRIDGE_NOTE} The client must be in the main AP's bridge group; that is checked before any request. Defaults to a preview of getApBridgeInfo; set dryRun:false to send once.`,
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'changeApBridgeRole',
            mutationSummary('change-ap-bridge-role', (args) => `${String(args.mainMac)}->${String(args.clientMac)}`),
            async ({ mainMac, clientMac, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'bridge role change',
                    dryRun,
                    preflight: async () => {
                        const info = (await client.getApBridgeInfo(mainMac, siteId, customHeaders)) as
                            | { childAps?: { deviceMac?: unknown }[] }
                            | undefined;
                        const children = (info?.childAps ?? []).map((child) =>
                            typeof child.deviceMac === 'string' ? normalizeMac(child.deviceMac) : ''
                        );
                        if (!children.includes(normalizeMac(clientMac))) {
                            throw new Error(
                                `${clientMac} is not a client AP of the bridge group of ${mainMac}; read getApBridgeInfo. No request was sent.`
                            );
                        }
                        return { bridge: info };
                    },
                    write: () => client.changeApBridgeRole(dashMac(mainMac), dashMac(clientMac), siteId, customHeaders),
                    warnings: ['The bridge link drops while both APs re-provision.'],
                })
        )
    );
}
