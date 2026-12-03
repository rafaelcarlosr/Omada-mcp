import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { siteInputSchema, toToolResult, wrapToolHandler } from '../server/common.js';

const inputSchema = siteInputSchema.extend({
    type: z
        .union([z.literal(0), z.literal(1)])
        .optional()
        .describe('Only CA certificates (0) or client certificates (1). Omit for both.'),
});

type Client = Pick<OmadaClient, 'listCertProfiles'>;

export function registerListCertProfilesTool(server: McpServer, client: Client): void {
    server.registerTool(
        'listCertProfiles',
        {
            description:
                'List the certificate profiles of the site (CA certificates and client certificates with private keys) used by gateway VPNs and 802.1X. Each row has the profile id, name, type (0 CA, 1 client), format (0 X.509, 1 DER), file names, file ids and MD5s, and expiredOn (epoch seconds).',
            inputSchema: inputSchema.shape,
        },
        wrapToolHandler('listCertProfiles', async ({ type, siteId, customHeaders }) =>
            toToolResult(await client.listCertProfiles(type, siteId, customHeaders))
        )
    );
}
