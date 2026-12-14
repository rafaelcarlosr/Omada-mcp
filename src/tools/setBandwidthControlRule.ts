import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { wrapMutationToolHandler } from '../server/common.js';
import {
    bandwidthControlRulePayloadSchema,
    findGridRecordById,
    setBandwidthControlRuleInputSchema,
    validateBandwidthControlPayloadReferences,
    verifiedGridRuleWrite,
} from './firewallTrafficShared.js';

export function registerSetBandwidthControlRuleTool(server: McpServer, client: OmadaClient): void {
    server.registerTool(
        'setBandwidthControlRule',
        {
            description:
                'Create or update a bandwidth control rule with dry-run preview support using the official Omada Open API BandwidthControlRule schema.',
            inputSchema: setBandwidthControlRuleInputSchema.shape,
            annotations: {
                destructiveHint: true,
            },
        },
        wrapMutationToolHandler(
            'setBandwidthControlRule',
            ({ ruleId, siteId }, result, mode) => ({
                action: ruleId ? 'update-bandwidth-control-rule' : 'create-bandwidth-control-rule',
                target: ruleId ?? siteId ?? 'default-site',
                siteId,
                mode,
                status: mode === 'dry-run' ? 'planned' : 'applied',
                summary: mode === 'dry-run' ? 'Planned bandwidth control rule mutation.' : 'Bandwidth control rule mutation requested.',
                result,
            }),
            async ({ ruleId, payload, dryRun, siteId, customHeaders }) => {
                const parsedPayload = bandwidthControlRulePayloadSchema.parse(payload);
                const existingRules = await client.getGridBandwidthCtrlRule(1, 1000, siteId, customHeaders);
                const before = ruleId ? findGridRecordById(existingRules, ruleId) : undefined;

                if (ruleId && !before) {
                    throw new Error(`No bandwidth control rule exists for ${ruleId}.`);
                }

                await validateBandwidthControlPayloadReferences(client, parsedPayload, siteId, customHeaders);

                if (dryRun) {
                    return {
                        accepted: true,
                        dryRun: true,
                        before,
                        plannedRule: parsedPayload,
                    };
                }

                return await verifiedGridRuleWrite({
                    label: 'bandwidth control rule',
                    ruleId,
                    nameKey: 'name',
                    payload: parsedPayload,
                    before: existingRules,
                    list: () => client.getGridBandwidthCtrlRule(1, 1000, siteId, customHeaders),
                    write: () =>
                        ruleId
                            ? client.updateBandwidthCtrlRule(ruleId, parsedPayload, siteId, customHeaders)
                            : client.createBandwidthCtrlRule(parsedPayload, siteId, customHeaders),
                });
            }
        )
    );
}
