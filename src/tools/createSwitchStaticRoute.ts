import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { switchStaticRoutePayloadSchema } from '../omadaClient/switchRouting.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';
import { routeView, routeWarnings, staticRouteSpec } from './switchRoutingShared.js';

export const ROUTE_FIELDS = {
    ipVersion: z.union([z.literal(0), z.literal(1)]).describe('0 IPv4, 1 IPv6.'),
    status: z.boolean().describe('true enables the route; create it disabled to check it first.'),
    destinations: z.array(z.string().trim().min(1)).min(1).max(16).describe('Up to 16 destinations as address/prefix, such as 198.51.100.0/24.'),
    nextHopIp: z.string().trim().min(1).describe('Next hop address, same IP version.'),
    distance: z.number().int().min(1).max(255).describe('Administrative distance 1-255.'),
    description: z.string().max(128).optional().describe('Up to 128 characters: letters, digits, space and -_@:/.+#.'),
};

const inputSchema = siteInputSchema.extend({
    switchMac: deviceMacSchema.describe('Switch MAC (AA-BB-CC-DD-EE-FF).'),
    ...ROUTE_FIELDS,
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createSwitchStaticRoute' | 'listSwitchStaticRoutes'>;

export function registerCreateSwitchStaticRouteTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createSwitchStaticRoute',
        {
            description:
                'Add a static route to a switch. Destinations and next hop are checked for the IP version before sending. An enabled route takes effect at once; a default route can cut the switch off from the controller. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createSwitchStaticRoute',
            mutationSummary('create-switch-static-route', (args) => String(args.switchMac)),
            async ({ switchMac, siteId, customHeaders, dryRun, ...fields }) => {
                const mac = dashMac(switchMac);
                const route = switchStaticRoutePayloadSchema.parse(fields);
                return await runCreate({
                    spec: staticRouteSpec(client, mac, siteId, customHeaders),
                    payload: routeView(route),
                    dryRun,
                    write: () => client.createSwitchStaticRoute(mac, route, siteId, customHeaders),
                    warnings: routeWarnings(route),
                });
            }
        )
    );
}
