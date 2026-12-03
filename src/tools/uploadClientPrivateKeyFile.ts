import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { describeUploadFile } from '../utils/uploadFile.js';
import { dryRunSchema, mutationSummary, runAction } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    path: z.string().min(1).describe('Private key file path relative to OMADA_UPLOAD_DIR. The key itself is never a tool argument.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'readUploadFile' | 'uploadCertProfileFile'>;

export function registerUploadClientPrivateKeyFileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'uploadClientPrivateKeyFile',
        {
            description:
                'Upload the private key of a client certificate profile (type 1) from a file the operator placed in OMADA_UPLOAD_DIR; disabled when that variable is unset. The key never passes through the conversation: previews and results show only its file name, size and MD5. Returns the privateKeyFileId for createCertProfile or updateCertProfile. An unused key stays stored until deleteCertProfileFile removes it. Defaults to a preview; set dryRun:false to upload once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: false },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'uploadClientPrivateKeyFile',
            mutationSummary('upload-client-private-key-file', (args) => String(args.path)),
            async ({ path, siteId, customHeaders, dryRun }) => {
                const file = await client.readUploadFile(path);
                return await runAction({
                    label: 'private key upload',
                    dryRun,
                    preflight: async () => describeUploadFile(file),
                    write: () => client.uploadCertProfileFile('client-private-key', file, siteId, customHeaders),
                });
            }
        )
    );
}
