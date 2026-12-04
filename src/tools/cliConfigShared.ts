import { z } from 'zod';

import { cliDeviceSchema, cliTypeSchema } from '../omadaClient/cliConfigs.js';
import type { OmadaClient } from '../omadaClient/index.js';
import type { CustomHeaders } from '../types/index.js';
import type { RecordLike, ResourceSpec } from './resourceMutationShared.js';
import { dashMac } from './settingSections.js';

export const cliTypeInputSchema = cliTypeSchema.describe(
    '0 site CLI (every switch of the site), 1 device CLI (chosen switches), 2 model CLI (one model).'
);

export const cliFieldsSchema = {
    description: z.string().max(256).optional().describe('Description, up to 256 characters.'),
    cliConfig: z.string().min(1).describe('Switch CLI commands, one per line; device CLI may use {{variables}} filled per device.'),
    devices: z.array(cliDeviceSchema).optional().describe('Device CLI only: the switches it targets (deviceMac) with optional variableMap values.'),
    model: z.string().trim().min(1).optional().describe('Model CLI only: switch model (listCliModels).'),
    modelVersion: z.string().trim().min(1).optional().describe('Model CLI only: model version.'),
};

/** CLI configurations of one type, unique by name, verified against their full content. */
export function cliConfigSpec(
    client: Pick<OmadaClient, 'listCliConfigs' | 'getCliConfig'>,
    cliType: number,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return {
        label: 'CLI configuration',
        list: () => client.listCliConfigs(cliType, 1, 1000, siteId, h),
        detail: (id) => client.getCliConfig(cliType, id, siteId, h),
    };
}

/** Device MACs in AA-BB-CC-DD-EE-FF form, as the controller reads them back. */
export function normalizeCliDevices<T extends { devices?: { deviceMac: string; variableMap?: Record<string, string> }[] }>(payload: T): T {
    return payload.devices
        ? { ...payload, devices: payload.devices.map((device) => ({ ...device, deviceMac: dashMac(device.deviceMac) })) }
        : payload;
}

/** Active configurations (status 0) were applied to switches; changing or deleting them is not tested, so it is refused. */
export function refuseActiveCli(record: RecordLike): void {
    if (record.status === 0) {
        throw new Error(
            'This CLI configuration is active (applied to switches). Changing or deleting an active configuration is not supported here; use the controller UI. No request was sent.'
        );
    }
}

export const CLI_WARNING =
    'Saved inactive: no command reaches a switch until the configuration is applied, which these tools do not do (use the controller UI).';
