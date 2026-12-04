import { normalizeMac, pick, type RecordLike } from './resourceMutationShared.js';

export function isRecord(value: unknown): value is RecordLike {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** A MAC in the controller's AA-BB-CC-DD-EE-FF form, whatever separators or case it came in. */
export function dashMac(mac: string): string {
    return (normalizeMac(mac).match(/../g) ?? []).join('-');
}

/**
 * Site radio settings are nested objects (roaming, mesh, beaconControl...) that the controller replaces
 * whole on PATCH. Sends each requested section merged over its current values, keeping only fields the
 * request schema accepts, so a partial change does not reset the rest of the section.
 */
export function mergeSettingSections(current: unknown, payload: RecordLike, allowed: Readonly<Record<string, readonly string[]>>): RecordLike {
    const base = isRecord(current) ? current : {};
    const merged: RecordLike = {};
    for (const [section, change] of Object.entries(payload)) {
        if (change === undefined) continue;
        const keys = allowed[section] ?? [];
        const existing = isRecord(base[section]) ? pick(base[section] as RecordLike, keys) : {};
        merged[section] = { ...existing, ...(change as RecordLike) };
    }
    return merged;
}
