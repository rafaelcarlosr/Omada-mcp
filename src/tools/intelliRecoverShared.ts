import { z } from 'zod';

import type { OmadaClient } from '../omadaClient/index.js';
import { deviceMacSchema, siteInputSchema } from '../server/common.js';
import type { CustomHeaders } from '../types/index.js';
import { applyAndVerify, dryRunSchema, normalizeMac, type RecordLike, toRecords } from './resourceMutationShared.js';
import { dashMac, isRecord } from './settingSections.js';

export type MonitorKind = 'device' | 'client';
type Client = Pick<
    OmadaClient,
    | 'listMonitoredDevices'
    | 'listEligibleMonitorDevices'
    | 'listMonitoredClients'
    | 'listEligibleMonitorClients'
    | 'verifyMonitorDevice'
    | 'verifyMonitorClient'
    | 'addMonitorDevices'
    | 'addMonitorClients'
    | 'deleteMonitorDevices'
    | 'deleteMonitorClients'
>;
interface Scope {
    siteId?: string;
    customHeaders?: CustomHeaders;
}

const PAGE_SIZE = 1000;

export const monitorChangeSchema = siteInputSchema.extend({
    macs: z.array(deviceMacSchema).min(1).max(100).describe('MACs to change (AA-BB-CC-DD-EE-FF).'),
    dryRun: dryRunSchema,
});

export const MONITOR_WARNING =
    'A monitored target that stops answering is power-cycled through its PoE uplink port, which also cuts anything else powered or connected behind it.';

/** Every row of a paged monitor list. */
async function allRows(read: (page: number, pageSize: number) => Promise<unknown>): Promise<RecordLike[]> {
    const rows: RecordLike[] = [];
    for (let page = 1; ; page++) {
        const result = await read(page, PAGE_SIZE);
        const data = toRecords(isRecord(result) && Array.isArray(result.data) ? result.data : []);
        rows.push(...data);
        const total = isRecord(result) && typeof result.totalRows === 'number' ? result.totalRows : rows.length;
        if (data.length < PAGE_SIZE || rows.length >= total) return rows;
    }
}

export async function listMonitored(client: Client, kind: MonitorKind, scope: Scope): Promise<RecordLike[]> {
    return await allRows((page, size) =>
        kind === 'device'
            ? client.listMonitoredDevices(page, size, scope.siteId, scope.customHeaders)
            : client.listMonitoredClients(page, size, scope.siteId, scope.customHeaders)
    );
}

async function listEligible(client: Client, kind: MonitorKind, scope: Scope): Promise<RecordLike[]> {
    return await allRows((page, size) =>
        kind === 'device'
            ? client.listEligibleMonitorDevices(page, size, scope.siteId, scope.customHeaders)
            : client.listEligibleMonitorClients(page, size, scope.siteId, scope.customHeaders)
    );
}

/** Whether each MAC is on the monitor list. */
async function membership(client: Client, kind: MonitorKind, macs: string[], scope: Scope): Promise<RecordLike> {
    const monitored = new Set((await listMonitored(client, kind, scope)).map((row) => normalizeMac(String(row.mac))));
    return Object.fromEntries(macs.map((mac) => [mac, monitored.has(normalizeMac(mac))]));
}

/**
 * Adds eligible targets once and verifies they are listed. 6.3 answers success for an ineligible target and adds
 * nothing, so each MAC must be on the eligible list and pass the controller's verify check first.
 */
export async function addMonitored(client: Client, kind: MonitorKind, rawMacs: string[], dryRun: boolean, scope: Scope): Promise<RecordLike> {
    const macs = [...new Set(rawMacs.map(dashMac))];
    const eligible = await listEligible(client, kind, scope);
    const rows = macs.map((mac) => eligible.find((row) => normalizeMac(String(row.mac)) === normalizeMac(mac)));
    const missing = macs.filter((_mac, i) => !rows[i] || rows[i]?.eligibleFlag === false);
    if (missing.length)
        throw new Error(`Not eligible for Intelli Recover (not on the eligible ${kind} list): ${missing.join(', ')}. No request was sent.`);
    const checks = await Promise.all(
        macs.map(async (mac, i) =>
            kind === 'device'
                ? await client.verifyMonitorDevice({ mac, deviceType: Number(rows[i]?.deviceType) }, scope.siteId, scope.customHeaders)
                : await client.verifyMonitorClient(mac, scope.siteId, scope.customHeaders)
        )
    );
    const refused = macs.filter((_mac, i) => !isRecord(checks[i]) || checks[i].eligibleFlag !== true);
    if (refused.length) {
        const reasons = refused.map((mac) => `${mac}: ${String((checks[macs.indexOf(mac)] as RecordLike | undefined)?.reason ?? 'refused')}`);
        throw new Error(`The controller refused monitoring for ${reasons.join('; ')}. No request was sent.`);
    }
    const before = await membership(client, kind, macs, scope);
    const requested = Object.fromEntries(macs.map((mac) => [mac, true]));
    const targets = rows.map((row) => ({ mac: row?.mac, name: row?.name, uplinkDevice: row?.uplinkDevice ?? row?.ClientUplinkDevice }));
    if (dryRun) return { accepted: true, dryRun: true, before, planned: requested, targets, warnings: [MONITOR_WARNING] };
    const result = await applyAndVerify({
        label: `Intelli Recover ${kind}`,
        action: 'update',
        write: () =>
            kind === 'device'
                ? client.addMonitorDevices(
                      macs.map((mac, i) => ({ mac, deviceType: Number(rows[i]?.deviceType) })),
                      scope.siteId,
                      scope.customHeaders
                  )
                : client.addMonitorClients(macs, scope.siteId, scope.customHeaders),
        read: async () => await membership(client, kind, macs, scope),
        requested,
    });
    return { ...result, warnings: [MONITOR_WARNING] };
}

/** Removes listed targets once and verifies they are gone; MACs not on the list are refused before sending. */
export async function removeMonitored(client: Client, kind: MonitorKind, rawMacs: string[], dryRun: boolean, scope: Scope): Promise<RecordLike> {
    const macs = [...new Set(rawMacs.map(dashMac))];
    const before = await membership(client, kind, macs, scope);
    const absent = macs.filter((mac) => before[mac] !== true);
    if (absent.length) throw new Error(`Not monitored by Intelli Recover: ${absent.join(', ')}. No request was sent.`);
    const requested = Object.fromEntries(macs.map((mac) => [mac, false]));
    if (dryRun) return { accepted: true, dryRun: true, before, planned: requested };
    return await applyAndVerify({
        label: `Intelli Recover ${kind}`,
        action: 'update',
        write: () =>
            kind === 'device'
                ? client.deleteMonitorDevices(macs, scope.siteId, scope.customHeaders)
                : client.deleteMonitorClients(macs, scope.siteId, scope.customHeaders),
        read: async () => await membership(client, kind, macs, scope),
        requested,
    });
}
