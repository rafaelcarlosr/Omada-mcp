import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { wrapMutationToolHandler } from '../server/common.js';
import { setAccessControlInputSchema } from './firewallTrafficShared.js';
import { mutationSummary, runSettings } from './resourceMutationShared.js';

type Client = Pick<OmadaClient, 'getAccessControl' | 'setAccessControl'>;

export function registerSetAccessControlTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setAccessControl',
        {
            description:
                'Replace the portal access control settings: pre-authentication access and authentication-free client policies (official PortalAccessControlOpenApiVO). Policy lists are replaced as a whole. Controller 6.3 keeps a list sent while its feature is off, so to remove policies send the feature enabled with an empty list, then disabled. Defaults to a preview of the current settings and differences; set dryRun:false to apply once and verify by readback.',
            inputSchema: setAccessControlInputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler(
            'setAccessControl',
            mutationSummary('set-access-control', (args) => args.siteId ?? 'default-site'),
            async ({ payload, dryRun, siteId, customHeaders }) =>
                await runSettings({
                    label: 'portal access control',
                    read: () => client.getAccessControl(siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setAccessControl(payload, siteId, customHeaders),
                    warnings: ['Pre-authentication and authentication-free policies let matching traffic bypass the portal.'],
                })
        )
    );
}
