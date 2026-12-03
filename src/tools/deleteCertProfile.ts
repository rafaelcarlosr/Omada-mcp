import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runDelete } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    certId: z.string().trim().min(1).describe('Certificate profile id from listCertProfiles.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteCertProfile' | 'listCertProfiles'>;

export function registerDeleteCertProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteCertProfile',
        {
            description:
                'Delete a certificate profile and its stored files. VPNs or 802.1X settings that use it lose their certificate. The profile must exist (the controller itself reports success for unknown ids). Defaults to a preview; set dryRun:false to delete and verify it is gone.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteCertProfile',
            mutationSummary('delete-cert-profile', (args) => String(args.certId)),
            async ({ certId, siteId, customHeaders, dryRun }) =>
                await runDelete({
                    spec: { label: 'certificate profile', list: () => client.listCertProfiles(undefined, siteId, customHeaders) },
                    id: certId,
                    dryRun,
                    write: () => client.deleteCertProfile(certId, siteId, customHeaders),
                    warnings: ['VPNs or 802.1X settings that use this profile lose their certificate.'],
                })
        )
    );
}
