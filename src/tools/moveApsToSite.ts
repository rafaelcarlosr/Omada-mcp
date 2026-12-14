import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary, normalizeMac, requireByMac, toRecords } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    apMacs: z.array(deviceMacSchema).min(1).max(100).describe('MAC addresses of access points in the source site (siteId), from listDevices.'),
    targetSiteId: z.string().trim().min(1).describe('ID of the site to move them to, from listSites.'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'listDevices' | 'listSites' | 'moveApsToSite'>;

export function registerMoveApsToSiteTool(server: McpServer, client: Client): void {
    server.registerTool(
        'moveApsToSite',
        {
            description:
                "Move access points to another site of the controller. They re-provision with the target site's SSIDs and settings and drop their wireless clients; their per-AP settings in the source site are lost. Checks that every AP is in the source site and that the target site exists before any request. Defaults to a preview; set dryRun:false to move once and verify that the APs are listed in the target site.",
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'moveApsToSite',
            mutationSummary('move-aps-to-site', (args) => `${(args.apMacs as string[]).length} APs -> ${String(args.targetSiteId)}`),
            async ({ apMacs, targetSiteId, siteId, customHeaders, dryRun }) => {
                const macs = apMacs.map(dashMac);
                const devices = await client.listDevices(siteId, customHeaders);
                const aps = macs.map((mac) => requireByMac(devices, mac, 'device'));
                const target = (await client.listSites(customHeaders)).find((site) => site.siteId === targetSiteId);
                if (!target) throw new Error(`Site ${targetSiteId} does not exist; read listSites. No request was sent.`);
                if (siteId !== undefined && siteId === targetSiteId) throw new Error('The target site is the source site. No request was sent.');
                const warnings = [
                    "The APs re-provision with the target site's configuration; wireless clients disconnect and per-AP settings of the source site are lost.",
                ];
                if (dryRun) {
                    return {
                        accepted: true,
                        dryRun: true,
                        target: { siteId: target.siteId, name: target.name },
                        aps: aps.map((ap) => ({ mac: ap.mac, name: ap.name, model: ap.model, status: ap.status })),
                        warnings,
                    };
                }
                const wanted = new Set(macs.map(normalizeMac));
                const result = await applyAndVerify({
                    label: 'AP site move',
                    action: 'request',
                    write: () => client.moveApsToSite({ targetSite: targetSiteId, apMacs: macs }, siteId, customHeaders),
                    read: async () => ({
                        inTargetSite: toRecords(await client.listDevices(targetSiteId, customHeaders))
                            .map((device) => (typeof device.mac === 'string' ? dashMac(device.mac) : ''))
                            .filter((mac) => wanted.has(normalizeMac(mac)))
                            .sort(),
                    }),
                    requested: { inTargetSite: [...macs].sort() },
                    verify: { attempts: 6, delayMs: 5000 },
                });
                return { ...result, warnings };
            }
        )
    );
}
