import { z } from 'zod';

import { apVlanPayloadSchema } from '../omadaClient/aps.js';

const VOIP_LAN_REQUIRED = 'voipVlanSetting.lanNetworkId is required when the VoIP VLAN mode is 1 (custom).';
const STATIC_IP_REQUIRED = 'voipVlanSetting.ip, ipMask and ipGateway are required when ipType is 0 (static).';

/** The AP VLAN change: at least one section, with the VoIP VLAN cross-field rules the spec states in prose. */
export const apVlanChangeSchema = apVlanPayloadSchema.superRefine((value, ctx) => {
    if (!value.mvlanSetting && !value.voipVlanSetting) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Send mvlanSetting, voipVlanSetting or both.' });
    }
    if (value.mvlanSetting?.mode === 1 && !value.mvlanSetting.lanNetworkId) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['mvlanSetting', 'lanNetworkId'],
            message: 'A custom management VLAN needs lanNetworkId.',
        });
    }
    const voip = value.voipVlanSetting;
    if (voip?.mode === 1) {
        if (!voip.lanNetworkId) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['voipVlanSetting', 'lanNetworkId'], message: VOIP_LAN_REQUIRED });
        if (voip.ipType === 0 && !(voip.ip && voip.ipMask && voip.ipGateway)) {
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['voipVlanSetting', 'ip'], message: STATIC_IP_REQUIRED });
        }
    }
});

export const AP_VLAN_DESCRIPTION =
    'mvlanSetting: management VLAN, mode 0 default or 1 custom with lanNetworkId (from listLanNetworks) and bridgeVlan for a multi-VLAN network. voipVlanSetting: mode 0 follows the management VLAN, 1 custom with lanNetworkId (not the management one), voipBridgeVlan, ipType 0 static (ip, ipMask, ipGateway, ipDns1/2) or 1 DHCP.';

export const AP_VLAN_WARNING =
    'A management VLAN the controller cannot reach leaves the AP unmanaged until it is reset or the VLAN is fixed at the switch; the AP re-provisions and its clients reconnect.';
