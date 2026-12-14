import type { RecordLike, Verification, VerifyOptions } from './resourceMutationShared.js';
import { attemptWrite, pollVerification, toRecords } from './resourceMutationShared.js';
import { dashMac, isRecord } from './settingSections.js';

/** One AP the controller refused inside an otherwise successful batch answer. */
export interface ApConfigFailure {
    mac: string;
    errorCode: number;
    msg?: string;
    /** The setting section that failed, when the controller names one (for example trunkSetting). */
    setting?: string;
}

function failure(mac: string, entry: RecordLike, setting?: string): ApConfigFailure | undefined {
    if (typeof entry.errorCode !== 'number' || entry.errorCode === 0) return undefined;
    return { mac, errorCode: entry.errorCode, ...(typeof entry.msg === 'string' ? { msg: entry.msg } : {}), ...(setting ? { setting } : {}) };
}

/**
 * Batch AP routes answer errorCode 0 with a configResultList that carries each AP's own result, and a
 * per-setting result under apConfigResultSettings (6.3: an EAP610 without LAG reports trunkSetting -39413).
 */
export function apConfigFailures(applied: unknown): ApConfigFailure[] {
    const list = isRecord(applied) ? applied.configResultList : undefined;
    const failures: ApConfigFailure[] = [];
    for (const entry of Array.isArray(list) ? toRecords(list) : []) {
        const mac = typeof entry.mac === 'string' ? dashMac(entry.mac) : 'unknown';
        const own = failure(mac, entry);
        if (own) failures.push(own);
        const settings = isRecord(entry.apConfigResultSettings) ? entry.apConfigResultSettings : {};
        for (const [setting, result] of Object.entries(settings)) {
            const nested = isRecord(result) ? failure(mac, result, setting) : undefined;
            if (nested) failures.push(nested);
        }
    }
    return failures;
}

export interface ApBatchInput {
    label: string;
    macs: readonly string[];
    planned: RecordLike;
    dryRun: boolean;
    write: () => Promise<unknown>;
    /** Reads one AP's setting; omit when the route has no readback. */
    read?: (mac: string) => Promise<unknown>;
    /** Fields each AP must read back; required with read. */
    requested?: RecordLike;
    warnings?: string[];
    verify?: VerifyOptions;
}

const SEVERITY: Record<Verification['status'], number> = { verified: 0, unverifiable: 1, unknown: 2, mismatch: 3 };

/** Send one batch write for several APs, report the APs the controller refused and verify the rest one by one. */
export async function runApBatch(input: ApBatchInput): Promise<RecordLike> {
    const { read } = input;
    const macs = input.macs.map(dashMac);
    const warnings = input.warnings?.length ? { warnings: input.warnings } : {};
    const before = read ? Object.fromEntries(await Promise.all(macs.map(async (mac) => [mac, await read(mac)] as const))) : undefined;
    if (input.dryRun) return { accepted: true, dryRun: true, aps: macs, ...(before ? { before } : {}), planned: input.planned, ...warnings };

    const outcome = await attemptWrite(input.label, 'batch update', input.write);
    const failures = outcome.acknowledged ? apConfigFailures(outcome.applied) : [];
    const refused = new Set(failures.map((item) => item.mac));
    const perAp: Record<string, Verification> = {};
    if (read && input.requested) {
        for (const mac of macs.filter((item) => !refused.has(item))) {
            perAp[mac] = await pollVerification(
                async () => {
                    const value = await read(mac);
                    return isRecord(value) ? value : undefined;
                },
                input.requested,
                outcome.acknowledged,
                input.verify
            );
        }
    }
    const statuses = Object.values(perAp).map((item) => item.status);
    let status: Verification['status'] = statuses.reduce<Verification['status']>(
        (worst, item) => (SEVERITY[item] > SEVERITY[worst] ? item : worst),
        'verified'
    );
    let reason: string | undefined;
    if (failures.length) {
        status = 'mismatch';
        reason = `The controller refused the change on ${refused.size} of ${macs.length} APs; see failures.`;
    } else if (!outcome.acknowledged) {
        status = 'unknown';
        reason = 'The batch request was not acknowledged. Read each AP before retrying.';
    } else if (!read) {
        status = 'unverifiable';
        reason = 'This route has no readback; the controller accepted the request for every AP.';
    }
    return {
        writeAcknowledged: outcome.acknowledged,
        ...(outcome.acknowledged ? { applied: outcome.applied } : {}),
        failures,
        verification: {
            status,
            attempts: Math.max(0, ...Object.values(perAp).map((item) => item.attempts)),
            differences: Object.values(perAp).flatMap((item) => item.differences),
            ...(reason ? { reason } : {}),
            perAp,
        },
        ...warnings,
    };
}
