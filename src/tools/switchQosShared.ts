import type { OmadaClient } from '../omadaClient/index.js';
import type { CustomHeaders } from '../types/index.js';
import type { RecordLike, ResourceSpec } from './resourceMutationShared.js';
import { dashMac, isRecord } from './settingSections.js';

/** Port and LAG lists come back in another order than they were sent; compare them sorted. */
export function sortQosRule(rule: RecordLike): RecordLike {
    const devices = Array.isArray(rule.deviceList) ? rule.deviceList : undefined;
    const networks = Array.isArray(rule.lanNetworkEntries) ? rule.lanNetworkEntries : undefined;
    return {
        ...rule,
        ...(devices
            ? {
                  deviceList: devices
                      .filter(isRecord)
                      .map((device) => ({
                          ...device,
                          ...(typeof device.mac === 'string' ? { mac: dashMac(device.mac) } : {}),
                          ...(Array.isArray(device.portList) ? { portList: [...device.portList].map(String).sort() } : {}),
                          ...(Array.isArray(device.lagList) ? { lagList: [...device.lagList].map(Number).sort((a, b) => a - b) } : {}),
                      }))
                      .sort((a, b) => String(a.mac).localeCompare(String(b.mac))),
              }
            : {}),
        ...(networks
            ? { lanNetworkEntries: [...networks].filter(isRecord).sort((a, b) => String(a.networkId).localeCompare(String(b.networkId))) }
            : {}),
    };
}

/** The QoS rule collection, normalised so verification ignores list order. */
export function qosRuleSpec(
    client: Pick<OmadaClient, 'listSwitchQosRules'>,
    siteId: string | undefined,
    customHeaders: CustomHeaders | undefined
): ResourceSpec {
    return { label: 'switch QoS rule', list: () => client.listSwitchQosRules(siteId, customHeaders), normalize: sortQosRule };
}

/**
 * QoS rule writes answer errorCode 0 with failDevices and successDevices. A rule the controller stored but a
 * switch did not apply is reported under deviceFailures and marked mismatch.
 */
export function withDeviceFailures(result: RecordLike): RecordLike {
    const applied = result.applied;
    const failed = isRecord(applied) && Array.isArray(applied.failDevices) ? applied.failDevices : [];
    if (!failed.length) return result;
    const verification = isRecord(result.verification) ? result.verification : {};
    return {
        ...result,
        deviceFailures: failed,
        verification: {
            ...verification,
            status: 'mismatch',
            reason: `The controller saved the change but ${failed.length} switch(es) did not apply it; see deviceFailures.`,
        },
    };
}

export const QOS_RULE_PAYLOAD_DESCRIPTION =
    'name, status, type (0 by LAN network with lanNetworkEntries; 1 by switch port with bindType 1 and deviceList; 2 custom with protocol, dscp, sPort/dPort and at most one LAN network), ipVersion ([0] IPv4, [1] IPv6, [0,1] both), queue 0-7, optional dscpReEnable with dscpRe (0-63, 64 auto), bindType 0 all switch ports or 1 chosen ones (deviceList: mac, stackDevice, portList as unit/slot/port such as "1/0/2", lagList).';
