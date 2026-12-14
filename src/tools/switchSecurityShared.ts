import type { RecordLike, ResourceSpec } from './resourceMutationShared.js';
import { normalizeMac, toRecords } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

/** Fields of ARP detection and DHCP snooping records that repeat the whole switch port and LAG configuration. */
const BULKY = ['allPorts', 'allLags', 'oswStack'];

/** An entry without the switch's full port and LAG dump. */
export function compactEntry(record: RecordLike): RecordLike {
    return Object.fromEntries(Object.entries(record).filter(([key]) => !BULKY.includes(key)));
}

/** A supporting switch with its ports reduced to number and name. */
export function compactSwitch(record: RecordLike): RecordLike {
    const ports = toRecords(Array.isArray(record.ports) ? record.ports : []).map((port) => ({ port: port.port, name: port.name }));
    return { ...compactEntry(record), ports };
}

/** Port numbers sorted, without the per-port function the controller does not return. */
export function portNumbers(ports: unknown): { port: number }[] {
    return toRecords(Array.isArray(ports) ? ports : [])
        .map((port) => Number(port.port))
        .filter((port) => Number.isInteger(port))
        .sort((a, b) => a - b)
        .map((port) => ({ port }));
}

/** An entry collection normalised for verification: dashed MAC and sorted port numbers. */
export function entrySpec(label: string, list: () => Promise<unknown>): ResourceSpec {
    return {
        label,
        list,
        nameKey: null,
        normalize: (record) => ({
            ...record,
            ...(typeof record.mac === 'string' ? { mac: dashMac(record.mac) } : {}),
            ports: portNumbers(record.ports),
        }),
    };
}

/** Refuse, before any request, ports the controller marks unselectable on this switch (its uplink and downlink ports). */
export function refuseUnselectablePorts(record: RecordLike, ports: readonly number[], feature: string): void {
    const blocked = new Set(toRecords(Array.isArray(record.unSelectedablePorts) ? record.unSelectedablePorts : []).map((port) => Number(port.port)));
    const refused = ports.filter((port) => blocked.has(port));
    if (refused.length) {
        throw new Error(
            `Ports ${refused.join(', ')} of ${String(record.mac)} are uplink or downlink ports the controller does not allow for ${feature}. No request was sent.`
        );
    }
}

/**
 * The switch a new entry is for, from the feature's switch list. 6.3 lists only switches without an entry yet,
 * so call entryForSwitch first. Refuses unselectable ports before any request.
 */
export function requireSelectablePorts(switches: unknown, switchMac: string, ports: readonly number[], feature: string): RecordLike {
    const wanted = normalizeMac(switchMac);
    const found = toRecords(switches).find((record) => typeof record.mac === 'string' && normalizeMac(record.mac) === wanted);
    if (!found)
        throw new Error(`Switch ${switchMac} is not offered for ${feature} in this site (unsupported or not adopted here). No request was sent.`);
    refuseUnselectablePorts(found, ports, feature);
    return compactSwitch(found);
}

/** The existing entry of one switch, if any; each switch has at most one entry per feature, and 6.3 then drops it from the feature's switch list. */
export function entryForSwitch(entries: unknown, switchMac: string): RecordLike | undefined {
    const wanted = normalizeMac(switchMac);
    return toRecords(entries).find((record) => typeof record.mac === 'string' && normalizeMac(record.mac) === wanted);
}
