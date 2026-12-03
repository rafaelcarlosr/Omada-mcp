import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    certId: z.string().trim().min(1).describe('Certificate profile id from listCertProfiles.'),
});

type Client = Pick<OmadaClient, 'getCertProfile'>;

export function registerGetCertProfileTool(server: McpServer, client: Client): void {
    server.registerTool(
        'getCertProfile',
        {
            description:
                'Show the certificate of one certificate profile as the controller parsed it: issuer, subject, serial number, validity dates, key size and signature algorithm.',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('getCertProfile', async ({ certId, siteId, customHeaders }) =>
            toToolResult(await client.getCertProfile(certId, siteId, customHeaders))
        )
    );
}
