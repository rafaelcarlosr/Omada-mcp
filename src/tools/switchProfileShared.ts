import type { OmadaClient } from '../omadaClient/index.js';
import * as schemas from '../omadaClient/requestSchemas.js';
import type { CustomHeaders } from '../types/index.js';
import { pick, type RecordLike, type ResourceSpec } from './resourceMutationShared.js';

export const SWITCH_PROFILE_WARNING =
    'Every switch port using this profile is re-provisioned and can briefly lose its link; check which ports use it before changing it on a site with uplinks.';

/** The writable fields of a v2 switch profile, as the create and modify routes take them. */
export const SWITCH_PROFILE_FIELDS = Object.keys(schemas.lanProfileSettingOpenApiVOSchema.shape);

/** Switch profiles of a site (v2), unique by name. */
export function switchProfileSpec(
    client: Pick<OmadaClient, 'listSwitchProfiles'>,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return { label: 'switch profile', list: async () => await client.listSwitchProfiles(1, 1000, siteId, h) };
}

/** The built-in All (type 0) and Disable (type 1) profiles, and any profile marked prohibitModify, are left alone. */
export function refuseBuiltInProfile(record: RecordLike): void {
    if (record.prohibitModify === true || record.type === 0 || record.type === 1) {
        throw new Error(`"${String(record.name)}" is a built-in switch profile and is not changed by this tool. No request was sent.`);
    }
}

/** The current profile reduced to its writable fields. */
export function writableProfile(record: RecordLike): RecordLike {
    return pick(record, SWITCH_PROFILE_FIELDS as readonly string[]);
}

const NETWORK_FIELDS = ['networkTagsSetting', 'tagNetworkIds', 'untagNetworkIds', 'tagBridgeVlanMap', 'untagBridgeVlanMap'] as const;

/**
 * 6.3 keeps the network fields of a profile only while vlanConfigEnable is true; otherwise it answers success and stores
 * networkTagsSetting 2 with no networks. Refuses requested network fields when the resulting profile has it off.
 */
export function checkNetworkFields(requested: RecordLike, vlanConfigEnable: unknown): void {
    const set = NETWORK_FIELDS.filter((key) => {
        const value = requested[key];
        return Array.isArray(value) ? value.length > 0 : value !== undefined;
    });
    if (set.length && vlanConfigEnable !== true) {
        throw new Error(
            `${set.join(', ')} take effect only with vlanConfigEnable: true (6.3 otherwise stores networkTagsSetting 2 with no networks). No request was sent.`
        );
    }
}
