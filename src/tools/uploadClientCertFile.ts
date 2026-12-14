import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { decodeInlineCertificate, describeUploadFile, type UploadFile } from '../utils/uploadFile.js';
import { dryRunSchema, mutationSummary, runAction } from './resourceMutationShared.js';

const inputSchema = siteInputSchema.extend({
    content: z.string().min(1).optional().describe('The certificate as PEM text, or base64 of a DER file. Give content and fileName, or path.'),
    fileName: z.string().optional().describe('File name the controller shows for inline content, e.g. client.pem.'),
    path: z.string().min(1).optional().describe('Instead of content: a file path relative to OMADA_UPLOAD_DIR.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'readUploadFile' | 'uploadCertProfileFile'>;

async function resolveFile(client: Client, args: { content?: string; fileName?: string; path?: string }): Promise<UploadFile> {
    if ((args.content === undefined) === (args.path === undefined))
        throw new Error('Give either content (with fileName) or path. No request was sent.');
    if (args.path !== undefined) return await client.readUploadFile(args.path);
    if (!args.fileName) throw new Error('fileName is required with inline content. No request was sent.');
    return decodeInlineCertificate(args.content as string, args.fileName);
}

export function registerUploadClientCertFileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'uploadClientCertFile',
        {
            description:
                'Upload a client certificate file for a client certificate profile (type 1); pair it with uploadClientPrivateKeyFile. Returns the clientCertFileId to pass to createCertProfile or updateCertProfile. The controller refuses files of 10 KB or more and a file identical to one it already holds. An unused file stays stored until deleteCertProfileFile removes it. Defaults to a preview of the file name, size and MD5; set dryRun:false to upload once.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: false },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'uploadClientCertFile',
            mutationSummary('upload-client-cert-file', (args) => String(args.path ?? args.fileName)),
            async ({ content, fileName, path, siteId, customHeaders, dryRun }) => {
                const file = await resolveFile(client, { content, fileName, path });
                return await runAction({
                    label: 'client certificate upload',
                    dryRun,
                    preflight: async () => describeUploadFile(file),
                    write: () => client.uploadCertProfileFile('client-cert', file, siteId, customHeaders),
                });
            }
        )
    );
}
