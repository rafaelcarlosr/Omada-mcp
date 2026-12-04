import { z } from 'zod';

import type { CustomHeaders, OmadaApiResponse } from '../types/index.js';
import type { RequestHandler } from './request.js';
import * as schemas from './requestSchemas.js';
import type { SiteOperations } from './site.js';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type In<S extends z.ZodTypeAny> = z.input<S>;

const macSchema = z.string().regex(/^[0-9a-f]{2}([:-][0-9a-f]{2}){5}$/i, 'A valid MAC address is required.');
const idSchema = z.string().trim().min(1, 'An identifier is required.');
const QUEUES = ['0', '1', '2', '3', '4', '5', '6', '7'] as const;

/** Rule types: 0 by LAN network, 1 by switch port, 2 custom (protocol, DSCP and L4 ports). */
export const switchQosRuleTypeSchema = z.union([z.literal(0), z.literal(1), z.literal(2)]);

/**
 * A switch QoS rule as created or replaced. id and index are assigned by the controller (order changes
 * go through reorderSwitchQosRules), and the cross-field rules the spec states in prose are checked here.
 */
export const switchQosRulePayloadSchema = schemas.oswQosRuleVOSchema
    .omit({ id: true, index: true })
    .extend({
        name: z.string().trim().min(1),
        type: switchQosRuleTypeSchema,
        ipVersion: z
            .array(z.union([z.literal(0), z.literal(1)]))
            .min(1)
            .max(2)
            .refine((list) => new Set(list).size === list.length, 'ipVersion entries must be unique.'),
        queue: z.number().int().min(0).max(7),
        dscp: z.number().int().min(0).max(63).optional(),
        dscpRe: z.number().int().min(0).max(64).optional(),
        bindType: z.union([z.literal(0), z.literal(1)]).optional(),
        sPort: z.number().int().min(0).max(65535).optional(),
        dPort: z.number().int().min(0).max(65535).optional(),
    })
    .superRefine((rule, ctx) => {
        const issue = (path: string, message: string): void => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
        if (rule.type === 0 && !rule.lanNetworkEntries?.length) issue('lanNetworkEntries', 'A network rule (type 0) needs lanNetworkEntries.');
        if (rule.type === 1 && rule.bindType !== 1) issue('bindType', 'A port rule (type 1) binds to chosen ports: set bindType 1 with deviceList.');
        if (rule.type === 2 && (rule.lanNetworkEntries?.length ?? 0) > 1)
            issue('lanNetworkEntries', 'A custom rule (type 2) takes at most one LAN network.');
        if (rule.type !== 2 && (rule.protocol !== undefined || rule.dscp !== undefined || rule.sPort !== undefined || rule.dPort !== undefined)) {
            issue('type', 'protocol, dscp, sPort and dPort apply only to custom rules (type 2).');
        }
        if (rule.bindType === 1 && !rule.deviceList?.some((device) => (device.portList?.length ?? 0) + (device.lagList?.length ?? 0) > 0)) {
            issue('deviceList', 'bindType 1 needs deviceList with at least one port or LAG.');
        }
        if (rule.bindType !== 1 && rule.deviceList?.length) issue('deviceList', 'deviceList applies only with bindType 1.');
        if (rule.dscpReEnable && rule.dscpRe === undefined) issue('dscpRe', 'dscpReEnable needs dscpRe (0-63, or 64 for auto).');
    });

/** Queue to DSCP values: all eight queues, each DSCP value 0-63 in exactly one queue. */
export const switchQosDscpMappingPayloadSchema = z
    .object({ mapping: z.record(z.enum(QUEUES), z.array(z.number().int().min(0).max(63))) })
    .strict()
    .superRefine((value, ctx) => {
        const missing = QUEUES.filter((queue) => !value.mapping[queue]);
        if (missing.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['mapping'], message: `Queues ${missing.join(', ')} are missing.` });
        const seen = new Map<number, string>();
        for (const [queue, values] of Object.entries(value.mapping)) {
            for (const dscp of values ?? []) {
                if (seen.has(dscp)) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        path: ['mapping', queue],
                        message: `DSCP ${dscp} is also in queue ${seen.get(dscp)}.`,
                    });
                }
                seen.set(dscp, queue);
            }
        }
        const unmapped = Array.from({ length: 64 }, (_, dscp) => dscp).filter((dscp) => !seen.has(dscp));
        if (unmapped.length)
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['mapping'], message: `DSCP values ${unmapped.join(', ')} are not mapped.` });
    });

export const switchQosQueueSchedulingPayloadSchema = schemas.queueSchedulerMappingVOSchema.extend({
    mapping: z.array(schemas.queueScheduleConfigVOSchema.extend({ queue: z.number().int().min(0).max(7) })).length(8, 'Send all eight queues.'),
});

export const switchQosModePayloadSchema = schemas.oswQosModeVOSchema.extend({ qosMode: z.union([z.literal(0), z.literal(1)]) });

/**
 * Site-wide switch QoS (04.7 transmission settings): the QoS mode, QoS rules, the queue-DSCP map and the
 * queue scheduler. Every route is verified against docs/openapi (see tests/omadaClient/switchQos.test.ts).
 */
export class SwitchQosOperations {
    constructor(
        private readonly request: RequestHandler,
        private readonly site: SiteOperations,
        private readonly buildPath: (path: string, version?: string) => string
    ) {}

    private async sitePath(siteId: string | undefined, suffix: string): Promise<string> {
        const resolvedSiteId = await this.site.resolveSiteId(siteId);
        return this.buildPath(`/sites/${encodeURIComponent(resolvedSiteId)}${suffix}`);
    }

    private async send(
        method: Method,
        siteId: string | undefined,
        suffix: string,
        body: unknown,
        customHeaders?: CustomHeaders,
        params?: Record<string, unknown>
    ): Promise<unknown> {
        const url = await this.sitePath(siteId, suffix);
        const config = { method, url, ...(body === undefined ? {} : { data: body }), ...(params ? { params } : {}) };
        return this.request.ensureSuccess(await this.request.request<OmadaApiResponse<unknown>>(config, true, customHeaders));
    }

    private async list(
        siteId: string | undefined,
        suffix: string,
        customHeaders?: CustomHeaders,
        params: Record<string, unknown> = {}
    ): Promise<unknown[]> {
        return await this.request.fetchPaginated<unknown>(await this.sitePath(siteId, suffix), params, customHeaders);
    }

    // ---- Mode ----
    public async getSwitchQosMode(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/switch-qos/qos-mode', undefined, h);
    }
    public async setSwitchQosMode(payload: In<typeof switchQosModePayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('PUT', siteId, '/switch-qos/qos-mode', switchQosModePayloadSchema.parse(payload), h);
    }

    // ---- Rules ----
    public async listSwitchQosRules(siteId?: string, h?: CustomHeaders, searchKey?: string): Promise<unknown[]> {
        return await this.list(siteId, '/switch-qos/qos-rule', h, searchKey ? { searchKey } : {});
    }
    public async createSwitchQosRule(payload: In<typeof switchQosRulePayloadSchema>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('POST', siteId, '/switch-qos/qos-rule', switchQosRulePayloadSchema.parse(payload), h);
    }
    public async updateSwitchQosRule(
        ruleId: string,
        payload: In<typeof switchQosRulePayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        const body = switchQosRulePayloadSchema.parse(payload);
        return await this.send('PUT', siteId, `/switch-qos/qos-rule/${encodeURIComponent(idSchema.parse(ruleId))}`, body, h);
    }
    public async setSwitchQosRuleStatus(ruleId: string, status: boolean, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const body = schemas.oswQosRuleStatusVOSchema.parse({ status });
        return await this.send('PUT', siteId, `/switch-qos/qos-rule/status/${encodeURIComponent(idSchema.parse(ruleId))}`, body, h);
    }
    public async deleteSwitchQosRule(ruleId: string, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('DELETE', siteId, `/switch-qos/qos-rule/${encodeURIComponent(idSchema.parse(ruleId))}`, undefined, h);
    }
    /** New positions by rule id (1 is evaluated first). */
    public async reorderSwitchQosRules(indexes: Record<string, number>, siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const parsed = z.record(idSchema, z.number().int().min(1)).parse(indexes);
        return await this.send('PUT', siteId, '/switch-qos/modify-index', schemas.dragSortIndexVOSchema.parse({ indexes: parsed }), h);
    }

    // ---- Queue-DSCP map and queue scheduler ----
    public async getSwitchQosDscpMapping(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/switch-qos/qos-rule/dscp-mapping', undefined, h);
    }
    public async setSwitchQosDscpMapping(
        payload: In<typeof switchQosDscpMappingPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PUT', siteId, '/switch-qos/qos-rule/dscp-mapping', switchQosDscpMappingPayloadSchema.parse(payload), h);
    }
    public async getSwitchQosQueueScheduling(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/switch-qos/qos-rule/scheduler-mapping', undefined, h);
    }
    public async setSwitchQosQueueScheduling(
        payload: In<typeof switchQosQueueSchedulingPayloadSchema>,
        siteId?: string,
        h?: CustomHeaders
    ): Promise<unknown> {
        return await this.send('PUT', siteId, '/switch-qos/qos-rule/scheduler-mapping', switchQosQueueSchedulingPayloadSchema.parse(payload), h);
    }

    // ---- Devices ----
    /** Switches a rule of this type can bind to; networkId narrows network rules. */
    public async listSwitchQosSelectableDevices(ruleType: number, siteId?: string, h?: CustomHeaders, networkId?: string): Promise<unknown[]> {
        return await this.list(siteId, '/switch-qos/qos-rule/selectable-devices', h, selectableParams(ruleType, networkId));
    }
    public async getSwitchQosSelectableDeviceMacs(ruleType: number, siteId?: string, h?: CustomHeaders, networkId?: string): Promise<unknown> {
        return await this.send('GET', siteId, '/switch-qos/qos-rule/selectable-devices/all', undefined, h, selectableParams(ruleType, networkId));
    }
    /** Switches that still run the old, profile-based QoS and can move to QoS rules. */
    public async listSwitchQosUpgradableDevices(siteId?: string, h?: CustomHeaders): Promise<unknown> {
        return await this.send('GET', siteId, '/switch-qos/upgradable-devices', undefined, h);
    }
    /** Brief info and capabilities of chosen switches (a read, although the route is a POST). */
    public async getSwitchQosDeviceInfo(switchMacs: string[], siteId?: string, h?: CustomHeaders): Promise<unknown> {
        const switchMacList = z.array(macSchema).min(1, 'At least one switch MAC is required.').parse(switchMacs);
        return await this.send('POST', siteId, '/switch-qos/qos-rule/device-info', { switchMacList }, h);
    }
}

function selectableParams(ruleType: number, networkId?: string): Record<string, unknown> {
    return { ruleType: switchQosRuleTypeSchema.parse(ruleType), ...(networkId ? { networkId: idSchema.parse(networkId) } : {}) };
}
