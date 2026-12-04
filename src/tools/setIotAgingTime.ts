import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

import type { OmadaClient } from '../omadaClient/index.js';
import { iotAgingTimeSchema } from '../omadaClient/siteExtras.js';
import { siteInputSchema, wrapMutationToolHandler } from '../server/common.js';
import { applyAndVerify, dryRunSchema, mutationSummary } from './resourceMutationShared.js';
import { isRecord } from './settingSections.js';

const inputSchema = siteInputSchema.extend({
    setting: iotAgingTimeSchema.describe('agingTime with format 0 seconds (30-86400), 1 minutes (1-1440) or 2 hours (1-24).'),
    dryRun: dryRunSchema,
});

type Client = Pick<OmadaClient, 'setIotAgingTime' | 'getIotAgingTime'>;

export function registerSetIotAgingTimeTool(server: McpServer, client: Client): void {
    server.registerTool(
        'setIotAgingTime',
        {
            description:
                'Set how long an IoT device stays registered without reporting data before its entry is removed. Defaults to a preview; set dryRun:false to apply once and verify by readback.',
            inputSchema: inputSchema.shape,
            annotations: { destructiveHint: true },
        },
        wrapMutationToolHandler<typeof inputSchema.shape>(
            'setIotAgingTime',
            mutationSummary('set-iot-aging-time', (args) => {
                const setting = args.setting as { agingTime?: unknown; format?: unknown } | undefined;
                return `${String(setting?.agingTime)} (format ${String(setting?.format)})`;
            }),
            async ({ setting, siteId, customHeaders, dryRun }) => {
                const read = async (): Promise<Record<string, unknown>> => {
                    const value = await client.getIotAgingTime(siteId, customHeaders);
                    return isRecord(value) ? { agingTime: value.agingTime, format: value.format } : {};
                };
                if (dryRun) return { accepted: true, dryRun: true, before: await read(), planned: setting };
                return await applyAndVerify({
                    label: 'IoT aging time',
                    action: 'update',
                    write: () => client.setIotAgingTime(setting, siteId, customHeaders),
                    read,
                    requested: setting,
                });
            }
        )
    );
}
