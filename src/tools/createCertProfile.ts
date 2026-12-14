import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { certProfilePayloadSchema } from '../omadaClient/profiles.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runCreate } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    payload: certProfilePayloadSchema.describe(
        'Certificate profile (official CertProfileRequestOpenApiVO): name (1-64 chars), type 0 CA certificate with caCertFileId, or type 1 client certificate with clientCertFileId, privateKeyFileId and optional privateKeyPassword; format 0 X.509 (PEM) or 1 DER. File ids come from the upload tools.'
    ),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'createCertProfile' | 'listCertProfiles'>;

export function registerCreateCertProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'createCertProfile',
        {
            description:
                'Create a certificate profile from files uploaded with uploadCaCertFile, or uploadClientCertFile and uploadClientPrivateKeyFile. The private key password is write-only and is not verified. Defaults to a preview; set dryRun:false to create once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'createCertProfile',
            mutationSummary('create-cert-profile', (args) => String((args.payload as { name?: unknown }).name)),
            async ({ payload, siteId, customHeaders, dryRun }) =>
                await runCreate({
                    spec: {
                        label: 'certificate profile',
                        list: () => client.listCertProfiles(undefined, siteId, customHeaders),
                        writeOnly: ['privateKeyPassword'],
                    },
                    payload,
                    dryRun,
                    write: () => client.createCertProfile(payload, siteId, customHeaders),
                })
        )
    );
}
