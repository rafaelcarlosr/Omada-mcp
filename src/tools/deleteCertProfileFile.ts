import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { dryRunSchema, mutationSummary, runAction, toRecords } from './resourceMutationShared.js';

const FILE_ID_KEYS = ['caCertFileId', 'clientCertFileId', 'privateKeyFileId'] as const;

const inputSchema = siteInputSchema.extend({
    fileId: z
        .string()
        .trim()
        .min(1)
        .describe('caCertFileId, clientCertFileId or privateKeyFileId returned by an upload tool and not used by any profile.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'deleteCertProfileFile' | 'listCertProfiles'>;

export function registerDeleteCertProfileFileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'deleteCertProfileFile',
        {
            description:
                'Delete an uploaded certificate or private key file that no certificate profile uses, such as one uploaded by mistake. Files of an existing profile are refused; deleteCertProfile removes those. The controller gives no readback of unused files and reports success even for unknown ids, so the result is reported as submitted. Defaults to a preview; set dryRun:false to delete once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'deleteCertProfileFile',
            mutationSummary('delete-cert-profile-file', (args) => String(args.fileId)),
            async ({ fileId, siteId, customHeaders, dryRun }) =>
                await runAction({
                    label: 'certificate file deletion',
                    dryRun,
                    preflight: async () => {
                        const profiles = toRecords(await client.listCertProfiles(undefined, siteId, customHeaders));
                        const owner = profiles.find((profile) => FILE_ID_KEYS.some((key) => profile[key] === fileId));
                        if (owner) {
                            throw new Error(
                                `File ${fileId} belongs to certificate profile "${String(owner.name)}" (${String(owner.id)}). Delete or update that profile instead. No request was sent.`
                            );
                        }
                        return { fileId, usedByProfile: false };
                    },
                    write: () => client.deleteCertProfileFile(fileId, siteId, customHeaders),
                })
        )
    );
}
