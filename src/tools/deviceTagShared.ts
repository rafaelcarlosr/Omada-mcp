import type { OmadaClient } from '../omadaClient/index.js';
import type { CustomHeaders } from '../types/index.js';
import { type RecordLike, type ResourceSpec, toRecords } from './resourceMutationShared.js';

/** Device tags of a site, keyed by tagId and unique by name. */
export function deviceTagSpec(client: Pick<OmadaClient, 'getDeviceTagList'>, siteId: string | undefined, h: CustomHeaders | undefined): ResourceSpec {
    return { label: 'device tag', list: () => client.getDeviceTagList(siteId, h), idKeys: ['tagId'], nameKey: 'name' };
}

/** Tag names on a device row: the list carries them as one comma-separated tagName. */
export function deviceTagNames(device: RecordLike): string[] {
    return typeof device.tagName === 'string' && device.tagName.trim()
        ? device.tagName
              .split(',')
              .map((name) => name.trim())
              .filter(Boolean)
              .sort()
        : [];
}

/** The tag names of each chosen device, read from the site device list; undefined entries mean the device is gone. */
export async function readDeviceTags(
    client: Pick<OmadaClient, 'listDevices'>,
    macs: string[],
    siteId: string | undefined,
    h: CustomHeaders | undefined
): Promise<Record<string, string[] | undefined>> {
    const devices = toRecords(await client.listDevices(siteId, h));
    return Object.fromEntries(
        macs.map((mac) => {
            const device = devices.find((row) => typeof row.mac === 'string' && row.mac.toUpperCase().replace(/:/g, '-') === mac);
            return [mac, device ? deviceTagNames(device) : undefined];
        })
    );
}
