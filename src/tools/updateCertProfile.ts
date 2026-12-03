import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { certProfilePayloadSchema } from '../omadaClient/profiles.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runUpdate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    certId: z.string().trim().min(1).describe('Certificate profile id from listCertProfiles.'),
    payload: certProfilePayloadSchema.describe(
        'Certificate profile (official CertProfileRequestOpenApiVO): name (1-64 chars), type 0 CA certificate with caCertFileId, or type 1 client certificate with clientCertFileId, privateKeyFileId and optional privateKeyPassword; format 0 X.509 (PEM) or 1 DER. File ids come from the upload tools.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'updateCertProfile' | 'listCertProfiles'>;

export function registerUpdateCertProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'updateCertProfile',
        {
            description:
                'Replace a certificate profile: rename it or point it at newly uploaded files. Send the whole profile, including the file ids it keeps, as listCertProfiles shows them. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'updateCertProfile',
            mutationSummary('update-cert-profile', (args) => String(args.certId)),
            async ({ certId, payload, siteId, customHeaders, dryRun }) =>
                await runUpdate({
                    spec: {
                        label: 'certificate profile',
                        list: () => client.listCertProfiles(undefined, siteId, customHeaders),
                        writeOnly: ['privateKeyPassword'],
                    },
                    id: certId,
                    payload,
                    dryRun,
                    guard: (record) => {
                        if (record.type !== payload.type) {
                            throw new Error('A certificate profile cannot change type; create a new profile instead. No request was sent.');
                        }
                    },
                    write: () => client.updateCertProfile(certId, payload, siteId, customHeaders),
                })
        )
    );
}
