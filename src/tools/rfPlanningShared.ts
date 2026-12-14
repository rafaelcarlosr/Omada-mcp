import type { OmadaClient } from '../omadaClient/index.js';
import type { CustomHeaders } from '../types/index.js';
import { type RecordLike, toRecords } from './resourceMutationShared.js';
import { dashMac, isRecord } from './settingSections.js';

/** How getRadioFrequencyPlanningResult reports a WLAN optimization run. */
export const RF_PLANNING_STATUS_NOTE =
    'Follow it with getRadioFrequencyPlanningResult: status 2 while it runs, 0 when it finished (with the planningHistroyId of the new run) and 3 after a cancel.';

export const RF_PLANNING_RUNNING = 2;

/** The current WLAN optimization result (status and the last run), refusing a malformed answer. */
export async function readRfPlanningResult(
    client: Pick<OmadaClient, 'getRadioFrequencyPlanningResult'>,
    siteId: string | undefined,
    customHeaders: CustomHeaders | undefined
): Promise<RecordLike> {
    const result = await client.getRadioFrequencyPlanningResult(siteId, customHeaders);
    if (!isRecord(result)) throw new Error('The controller returned an unexpected WLAN optimization result; its state cannot be established.');
    return result;
}

/** MACs (AA-BB-CC-DD-EE-FF) of the APs currently excluded from WLAN optimization. */
export async function readExcludedApMacs(
    client: Pick<OmadaClient, 'listRfPlanningExcludedAps'>,
    siteId: string | undefined,
    customHeaders: CustomHeaders | undefined
): Promise<string[]> {
    return toRecords(await client.listRfPlanningExcludedAps(siteId, customHeaders))
        .map((ap) => (typeof ap.mac === 'string' ? dashMac(ap.mac) : undefined))
        .filter((mac): mac is string => mac !== undefined);
}
