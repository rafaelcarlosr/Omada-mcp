import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { wrapMutationToolHandler } from '../server/common.js';
import { gatewayAclConfigModeSchema, setAclConfigTypeInputSchema } from './gatewayAclShared.js';
import { mutationSummary, runSettings } from './resourceMutationShared.js';

type Client = Pick<OmadaClient, 'getAclConfigTypeSetting' | 'setAclConfigTypeSetting'>;

export function registerSetAclConfigTypeSettingTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setAclConfigTypeSetting',
        {
            description:
                'Set the gateway ACL mode: 0 = through profiles, 1 = custom. Use this before creating custom gateway ACL rules if needed. Defaults to a preview of the current mode; set dryRun:false to apply once and verify by readback.',
            inputSchema: setAclConfigTypeInputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler(
            'setAclConfigTypeSetting',
            mutationSummary('set-acl-config-type-setting', (args) => args.siteId ?? 'default-site'),
            async ({ mode, dryRun, siteId, customHeaders }) => {
                const payload = gatewayAclConfigModeSchema.parse({ mode });
                return await runSettings({
                    label: 'gateway ACL mode',
                    read: () => client.getAclConfigTypeSetting(siteId, customHeaders),
                    payload,
                    dryRun,
                    write: () => client.setAclConfigTypeSetting(payload, siteId, customHeaders),
                    warnings: ['Switching the ACL mode changes which gateway ACL rules the gateway enforces.'],
                });
            }
        )
    );
}
