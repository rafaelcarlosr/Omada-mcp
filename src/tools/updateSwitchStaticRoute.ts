import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchStaticRoutePayloadSchema } from '../omadaClient/switchRouting.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { ROUTE_FIELDS } from './createSwitchStaticRoute.js';
import { dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { routeView, routeWarnings, staticRouteSpec } from './switchRoutingShared.js';

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    routeId: z.string().trim().min(1).describe('Static route ID from listSwitchStaticRoutes.'),
    ...ROUTE_FIELDS,
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listSwitchStaticRoutes' | 'updateSwitchStaticRoute'>;

export function registerUpdateSwitchStaticRouteTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateSwitchStaticRoute',
        {
            description:
                'Replace a switch static route (send every field; the controller replaces the whole route). Use status to enable or disable it. Defaults to a preview of the current route; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateSwitchStaticRoute',
            mutationSummary('update-switch-static-route', (args) => String(args.routeId)),
            async ({ switchMac, routeId, siteId, customHeaders, dryRun, ...fields }) => {
                const mac = dashMac(switchMac);
                const route = switchStaticRoutePayloadSchema.parse(fields);
                return await runUpdate({
                    spec: staticRouteSpec(client, mac, siteId, customHeaders),
                    id: routeId,
                    payload: routeView(route),
                    dryRun,
                    write: () => client.updateSwitchStaticRoute(mac, routeId, route, siteId, customHeaders),
                    warnings: routeWarnings(route),
                });
            }
        )
    );
}
