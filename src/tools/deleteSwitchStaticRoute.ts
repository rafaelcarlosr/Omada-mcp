import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { staticRouteSpec } from './switchRoutingShared.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    routeId: z.string().trim().min(1).describe('Static route ID from listSwitchStaticRoutes.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteSwitchStaticRoute' | 'listSwitchStaticRoutes'>;

export function registerDeleteSwitchStaticRouteTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteSwitchStaticRoute',
        {
            description:
                'Delete a switch static route; traffic it carried falls back to other routes. Defaults to a preview of the route; set dryRun:false to delete once and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteSwitchStaticRoute',
            mutationSummary('delete-switch-static-route', (args) => String(args.routeId)),
            async ({ switchMac, routeId, siteId, customHeaders, dryRun }) => {
                const mac = dashMac(switchMac);
                return await runDelete({
                    spec: staticRouteSpec(client, mac, siteId, customHeaders),
                    id: routeId,
                    dryRun,
                    write: () => client.deleteSwitchStaticRoute(mac, routeId, siteId, customHeaders),
                });
            }
        )
    );
}
