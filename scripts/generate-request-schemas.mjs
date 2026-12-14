#!/usr/bin/env node
/**
 * generate-request-schemas.mjs
 *
 * Generates strict Zod request-body schemas from the checked-in official Omada
 * OpenAPI specs (docs/openapi/*.json) so write tools validate payloads exactly
 * as documented, including required fields, patterns, and numeric bounds.
 *
 *   node scripts/generate-request-schemas.mjs          # write src/omadaClient/requestSchemas.ts
 *   node scripts/generate-request-schemas.mjs --check  # fail if the file is stale
 *
 * The output is excluded from Biome so --check can compare it byte-for-byte.
 *
 * Java Bean Validation patterns are full-string matches, so each pattern is
 * anchored as ^(?:pattern)$. Patterns that JavaScript cannot compile are omitted
 * and listed in the generated header.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outFile = join(root, 'src', 'omadaClient', 'requestSchemas.ts');

/**
 * Request-body component schemas used by write tools, grouped by tag spec.
 *
 * `suffix` is part of every exported identifier and is kept stable across spec
 * refreshes so consumers do not change when TP-Link renumbers its tag groups:
 * '' = site settings, '01' = account, '03' = device, '05' = client,
 * '06' = hotspot, '08' = maintenance (the tag
 * numbers of the original 18-group spec). Schemas that share a suffix must be
 * identical wherever they are reached; the generator fails otherwise.
 */
const TARGETS = [
    {
        file: '01-account.json',
        suffix: '01',
        names: ['ModifyControllerRoleVO', 'MFAConfigOpenApiVO', 'IdpMetadataOpenApiVO', 'ExternalUserGroupOpenApiVO'],
    },
    {
        file: '02-organization.json',
        suffix: '02',
        names: [
            'SiteStatisticList',
            'CreateSiteEntity',
            'UpdateSiteEntity',
            'CreateSiteTagOpenApiVO',
            'Site Tag',
            'Scenario',
            'DeviceAccountSettingOpenApiVO',
            'CreateSiteTemplateEntity',
            'CreateSiteByTemplate',
            'UpdateSiteByTemplate',
            'CopySiteTemplateOpenApiVO',
            'BindSiteOpenApiVO',
            'BatchSyncSitesOpenApiVO',
        ],
    },
    {
        file: '03-device.json',
        suffix: '03',
        names: [
            'OswStaticRoutingConfigOpenApiVO',
            'OswVrfConfigOpenApiVO',
            'StpInstanceDetailVO',
            'ApUpdateWlanGroupOpenApiVO',
            'LocateDeviceRequest',
            'AdoptDeviceRequest',
            'OswPoeRecoverOpenApiVO',
            'CreatePortTagOpenApiVO',
            'PortTagOpenApiVO',
            'OswCableTestTestingPortOpenApiVO',
            'ClearCountersVO',
            'SwitchGeneralConfig',
            'RFScanCommand',
            'ApSsidOverrideOpenApiV2VO',
            'UpdateApVlanOpenApiVO',
            'BatchUpdateApVlanOpenApiVO',
            'ApUplinkConfigOpenApiVO',
            'ApManagementSsidConfig',
            'UpdateApTrunkSettingOpenApiVO',
            'BatchUpdateApLagOpenApiVO',
            'UpdateApAntSwitchConfig',
            'SpeedTestCommand',
            'ApMoveSiteOpenApiVO',
            'BatchUpdateMultiApPortsOpenApiVO',
            'ChangeP2pRole',
        ],
    },
    {
        file: '04.1-site-network-setting-authentication.json',
        suffix: '',
        names: ['PortalCandidatesOpenApiVO', 'UpdateMacAuthOpenApiVO', 'Dot1xEapOpenApiVO', 'PortalSetting'],
    },
    {
        file: '04.2-site-network-setting-general.json',
        suffix: '',
        names: [
            'CreateMdnsRuleOpenApiVO',
            'SSHSetting',
            'SiteRemoteLoggingSetting',
            'SiteLldpSetting',
            'SnmpSettingOpenApiVO',
            'PortScheduleOpenApiVO',
            'PoeScheduleOpenApiVO',
            'SiteLedSetting',
            'SiteRememberDeviceSetting',
            'PortalLogoutConfigOpenApiVO',
            'SiteMulticastRateLimitSetting',
            'SiteJumboOpenApiVO',
            'SiteLagHashAlgOpenApiVO',
            'SiteRoamingSetting',
            'SiteMeshSetting',
            'SiteBandSteeringSetting',
            'SiteBeaconControlSetting',
        ],
    },
    {
        file: '04.3-site-network-setting-network.json',
        suffix: '',
        names: [
            'LanNetworkOpenApiV2VO',
            'LanProfileConfigOpenApiVO',
            'LanProfileSettingOpenApiVO',
            'Create VLANs',
            'BatchIsolateInterfaceOpenApiVO',
            'LanNetworkOpenApiV3VO',
            'SelectMacsWithVlanVO',
            'VlanNetworkVlansVO',
            'CreateWlanGroupOpenApiVO',
            'UpdateWlanGroupOpenApiVO',
            'CreateSsidOpenApiVO',
            'LanDnsOpenApiVO',
            'MailServerOpenApiVO',
            'ModifySpeedTestV2SettingOpenApiVO',
            'UpdateSsidBandSteerOpenApiVO',
            'UpdateSsidBasicConfigOpenApiVO',
            'UpdateSsidDhcpOptionOpenApiVO',
            'UpdateSsidEnableStatusOpenApiVO',
            'UpdateSsidHotspotV2SettingOpenApiVO',
            'UpdateSsidLoadBalanceOpenApiVO',
            'UpdateSsidMacFilterOpenApiVO',
            'UpdateSsidMultiCastOpenApiVO',
            'UpdateSsidRateControlOpenApiVO',
            'UpdateSsidRateLimitOpenApiVO',
            'UpdateWifiCallingOpenApiVO',
            'UpdateSsidWlanScheduleOpenApiVO',
            'CreateApGroupOpenApiVO',
            'UpdateApGroupOpenApiVO',
            'UpdateSsidBindApGroupOpenApiVO',
            'LanMulticastVO',
            'RFPlanningScheduleConfigOpenApiVO',
            'RF Planning Deploy Config',
            'Optimization Strategy',
            'Applied Config',
        ],
    },
    {
        file: '04.4-site-network-setting-profiles.json',
        suffix: '',
        names: [
            'CreateGroupOpenApiVO',
            'CreateTimeRangeProfileOpenApiVO',
            'UpdateTimeRangeProfileOpenApiVO',
            'CreateRateLimitProfileOpenApiVO',
            'UpdateRateLimitProfileOpenApiVO',
            'GatewayQosServiceOpenApiVO',
            'BonjourServiceOpenApiVO',
            'ApnProfileConfig',
            'CreateWifiCallingProfileOpenApiVO',
            'CopyWifiCallingProfileOpenApiVO',
            'OuiProfileOpenApiVO',
            'CreateRadiusProfileOpenApiVO',
            'CreateLdapProfileOpenApiVO',
            'CreateRadiusUserOpenApiVO',
            'PpskProfile V2',
            'PpskProfile',
            'AddPSKsOpenApiVO',
            'DeletePSKsOpenApiVO',
            'CertProfileRequestOpenApiVO',
            'CertProfileFileIdVO',
        ],
    },
    {
        file: '04.6-site-network-setting-security.json',
        suffix: '',
        names: [
            'UrlFilteringOpenApiVO',
            'AttackDefenseSetting',
            'IpsInfo',
            'ClientTrafficOpenApiQueryDataVO',
            'UpdateWidsConfigOpenApiVO',
            'UpdateWipsConfigOpenApiVO',
            'New IPS allow list entry',
            'Modify IPS allow list entry',
            'IpsSignatureConfig',
            'UrlFilterGlobalOpenApiVO',
            'GatewayCustomACLAddEntity',
            'Gateway Custom ACL modify entity',
            'FirewallSetting',
            'ArpDetectStatusVO',
            'DhcpSnoopStatusVO',
            'DeviceVO',
        ],
    },
    {
        file: '04.7-site-network-setting-transmission.json',
        suffix: '',
        names: [
            'ALGSetting',
            'PortForwardingConfig',
            'OtoNatOpenApiVO',
            'StaticRoutingConfig',
            'PolicyRoutingConfig',
            'OuiBasedVlanApOpenApiVO',
            'SessionLimitRuleOpenApiVO',
            'Session limit entity',
            'BandwidthControl',
            'OswQosRuleVO',
            'ClassRuleOpenApiVO',
            'TagOutConfigOpenApiVO',
            'OswQosRuleStatusVO',
            'QueueSchedulerMappingVO',
            'DscpMappingVO',
            'OswQosModeVO',
            'DragSortIndexVO',
        ],
    },
    {
        file: '04.8-site-network-setting-vpn.json',
        suffix: '',
        names: [
            'SslVpnLockCreateAndModifyOpenApiVO',
            'SiteToSiteVpn',
            'ClientToSiteVpnServer',
            'ClientToSiteVpnClient',
            'WireguardOpenApiVO',
            'SslVpnResourceConfigOpenApiVO',
            'SslVpnResourceModifyOpenApiVO',
            'SslVpnResourceGroupConfigOpenApiVO',
            'SslVpnResourceGroupModifyOpenApiVO',
            'SslVpnUserGroupConfigOpenApiVO',
            'SslVpnUserGroupModifyOpenApiVO',
            'SslVpnLockConfigOpenApiVO',
            'SslVpnLockModifyOpenApiVO',
            'VpnUserConfigVO',
            'UpdateEoGreTunnelSettingOpenApiVO',
        ],
    },
    {
        file: '05-site-device-config.json',
        suffix: '',
        names: [
            'CreateDdnsOpenApiVO',
            'DnsCacheOpenApiVO',
            'DnsProxySettingOpenApiVO',
            'IPMacBindingGeneralSetting',
            'MacFilteringGeneralSetting',
            'UpnpSettingOpenApiVO',
            'MacFiltering',
            'IPMacBinding',
            'ConfigIotServerOpenApiVO',
            'MldOpenApiVO',
            'IotRadioSettingOpenApiVO',
            'RrmSettingOpenApiVO',
        ],
    },
    {
        file: '06-client.json',
        suffix: '05',
        names: ['Client Name Setting', 'Client Lock To AP Setting', 'Client Stat Query', 'ClientIncidentCountRequestOpenApiVO'],
    },
    {
        file: '07-hotspot.json',
        suffix: '06',
        names: [
            'CreateVoucherGroupOpenApiVO',
            'CreateLocalUserOpenApiVO',
            'ModifyLocalUserOpenApiVO',
            'Hotspot Operator',
            'SelectVoucherGroupOpenApiVO',
            'SelectIdsOpenApiVO',
            'EditVoucherGroupPatternOpenApiVO',
            'HotspotSiteSettingOpenApiVO',
            'CreateFormAuthOpenApiVO',
            'Form Auth Result Selector',
            'ExtendOpenApiVO',
            'Delete Filter Info',
            'SelectLocalUsersOpenApiVO',
        ],
    },
    { file: '13-monitor.json', suffix: '', names: ['CreateTabOpenApiVO', 'UpdateTabOpenApiVO', 'BatchEditTabs', 'ReportTab'] },
    { file: '14-maintenance.json', suffix: '08', names: ['AutoBackupOpenApiVO', 'ModifyHistoryRetentionOpenApiVO'] },
    {
        file: '21-global-setting.json',
        suffix: '21',
        names: [
            'Client Active Timeout',
            'History Retention',
            'DeviceAccessManagementVO',
            'UI Interface',
            'Experience Improvement Program',
            'General Setting',
            'Radius Proxy Server Setting RequestBody',
            'Built In RADIUS Server Config RequestBody',
            'Remote Log',
            'Log Level',
            'ClientRecognitionEnableOpenApiVO',
            'ClientDetailInformationSettingVO',
            'OpenApiWebhookSettingAddVO',
            'OpenApiWebhookSettingEditVO',
            'OpenApiWebhookSettingTestVO',
            'SendMailServerOpenApiVO',
            'Channel Upgrade',
        ],
    },
    { file: '16-log.json', suffix: '', names: ['AuditLogNotificationSettingEditOpenApiVO'] },
    {
        file: '22-global-security.json',
        suffix: '22',
        names: ['QueryThreatMapOpenApiVO', 'QueryCountryThreatListOpenApiVO', 'OpsBlockedCountryOpenApiVO'],
    },
    {
        file: '17-incident-detect.json',
        suffix: '',
        names: [
            'AnomalyEventSettingEditOpenApiVO',
            'SetNotificationOpenApiVO',
            'AnomalyListSettingVO',
            'DeleteAnomalyListSettingVO',
            'IncidentRankingQueryVO',
        ],
    },
    { file: '18-intelli-recover.json', suffix: '', names: ['IntelliRecoverSetting'] },
];

const MAX_DESCRIPTION = 240;

/**
 * Many integer bounds appear only in field prose ("within the range of 1-65535").
 * They are applied as min/max when no machine-readable bound exists. Ranges that
 * depend on another field's unit are skipped.
 */
const PROSE_RANGE = /(?:within|in) the range of\s*\(?\s*(-?\d{1,3}(?:,\d{3})+|-?\d+)\s*(?:-|–|~|to)\s*(-?\d{1,3}(?:,\d{3})+|-?\d+)/i;
const CONDITIONAL_RANGES = new Set(['rekeyPskInterval', 'rekeyEntInterval', 'customTimeout']);
const omittedPatterns = [];

function identifier(suffix, name) {
    const words = name
        .replace(/[^A-Za-z0-9]+/g, ' ')
        .trim()
        .split(/\s+/);
    const camel = words.map((word, index) => (index === 0 ? word[0].toLowerCase() + word.slice(1) : word[0].toUpperCase() + word.slice(1))).join('');
    return `${camel}${suffix}Schema`.replace(/^(\d)/, '_$1');
}

/** identifier -> { body, file } across every target file, so shared nested components are emitted once. */
const registry = new Map();

function describe(text) {
    if (!text) return '';
    const clean = text
        .replace(/<br\s*\/?>/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    if (!clean) return '';
    const short = clean.length > MAX_DESCRIPTION ? `${clean.slice(0, MAX_DESCRIPTION - 1)}…` : clean;
    return `.describe(${JSON.stringify(short)})`;
}

/**
 * Java octal escapes (backslash-0 followed by up to three octal digits) mean one character, but JavaScript reads
 * backslash-0177 as backslash-017 plus a literal "7", which would forbid that digit. They are rewritten as hex escapes.
 */
function javaOctalToJs(pattern) {
    let out = '';
    for (let index = 0; index < pattern.length; index++) {
        const char = pattern[index];
        if (char !== '\\') {
            out += char;
            continue;
        }
        const octal = /^0([0-3][0-7]{2}|[0-7]{1,2})/.exec(pattern.slice(index + 1));
        if (octal) {
            out += `\\x${Number.parseInt(octal[1], 8).toString(16).padStart(2, '0')}`;
            index += octal[0].length;
        } else {
            out += pattern.slice(index, index + 2);
            index++;
        }
    }
    return out;
}

function patternFor(pattern, where) {
    const anchored = `^(?:${javaOctalToJs(pattern)})$`;
    try {
        new RegExp(anchored);
        return `.regex(new RegExp(${JSON.stringify(anchored)}))`;
    } catch {
        omittedPatterns.push(where);
        return '';
    }
}

function createGenerator(file, suffix, spec) {
    const components = spec.components?.schemas ?? {};
    const emitted = new Map(); // component name -> identifier
    const order = [];
    const visiting = new Set();

    function refName(ref) {
        return ref.split('/').pop();
    }

    function component(name) {
        if (emitted.has(name)) return emitted.get(name);
        if (!components[name]) throw new Error(`${file}: missing component ${name}`);
        if (visiting.has(name)) throw new Error(`${file}: recursive component ${name} is not supported`);
        visiting.add(name);
        const id = identifier(suffix, name);
        const body = expression(components[name], name);
        visiting.delete(name);
        emitted.set(name, id);
        const previous = registry.get(id);
        if (previous && previous.body !== body) {
            throw new Error(`${file}: component ${name} differs from the copy in ${previous.file}; give one of the targets its own suffix`);
        }
        if (!previous) {
            registry.set(id, { body, file });
            order.push(`export const ${id} = ${body};`);
        }
        return id;
    }

    function withProseRange(key, value) {
        const target = value.type === 'array' ? value.items : value;
        if (!target || target.type !== 'integer' || target.minimum !== undefined || target.maximum !== undefined) return value;
        if (CONDITIONAL_RANGES.has(key)) return value;
        const match = PROSE_RANGE.exec(value.description ?? '');
        if (!match) return value;
        const bounded = { ...target, minimum: Number(match[1].replaceAll(',', '')), maximum: Number(match[2].replaceAll(',', '')) };
        return value.type === 'array' ? { ...value, items: bounded } : bounded;
    }

    function expression(schema, where) {
        if (schema.$ref) return component(refName(schema.$ref));
        if (schema.allOf?.length === 1) return expression(schema.allOf[0], where);
        if (schema.oneOf || schema.anyOf) {
            const variants = (schema.oneOf ?? schema.anyOf).map((item, index) => expression(item, `${where}|${index}`));
            return variants.length === 1 ? variants[0] : `z.union([${variants.join(', ')}])`;
        }
        if (schema.allOf) throw new Error(`${file}: allOf with several members at ${where} is not supported`);

        const type = schema.type ?? (schema.properties ? 'object' : undefined);
        let out;
        switch (type) {
            case 'object': {
                if (!schema.properties) {
                    out = 'z.record(z.string(), z.unknown())';
                    break;
                }
                const required = new Set(schema.required ?? []);
                const fields = Object.entries(schema.properties).map(([key, value]) => {
                    const inner = expression(withProseRange(key, value), `${where}.${key}`);
                    const optional = required.has(key) ? '' : '.optional()';
                    return `${JSON.stringify(key)}: ${inner}${optional}${describe(value.description)}`;
                });
                out = `z.object({ ${fields.join(', ')} }).strict()`;
                break;
            }
            case 'array': {
                out = `z.array(${expression(schema.items ?? {}, `${where}[]`)})`;
                if (schema.minItems !== undefined) out += `.min(${schema.minItems})`;
                if (schema.maxItems !== undefined) out += `.max(${schema.maxItems})`;
                break;
            }
            case 'integer':
            case 'number': {
                out = type === 'integer' ? 'z.number().int()' : 'z.number().finite()';
                if (schema.enum) {
                    out =
                        schema.enum.length === 1
                            ? `z.literal(${schema.enum[0]})`
                            : `z.union([${schema.enum.map((v) => `z.literal(${v})`).join(', ')}])`;
                    break;
                }
                if (schema.minimum !== undefined) out += `.min(${schema.minimum})`;
                if (schema.maximum !== undefined) out += `.max(${schema.maximum})`;
                break;
            }
            case 'string': {
                if (schema.enum) {
                    out = `z.enum([${schema.enum.map((v) => JSON.stringify(v)).join(', ')}])`;
                    break;
                }
                out = 'z.string()';
                if (schema.minLength !== undefined) out += `.min(${schema.minLength})`;
                if (schema.maxLength !== undefined) out += `.max(${schema.maxLength})`;
                if (schema.pattern) out += patternFor(schema.pattern, `${file}:${where}`);
                break;
            }
            case 'boolean':
                out = 'z.boolean()';
                break;
            default:
                out = 'z.unknown()';
        }
        return out;
    }

    return { component, order };
}

const sections = [];
for (const { file, suffix, names } of TARGETS) {
    const spec = JSON.parse(readFileSync(join(root, 'docs', 'openapi', file), 'utf8'));
    const generator = createGenerator(file, suffix, spec);
    for (const name of names) generator.component(name);
    if (generator.order.length) sections.push(`// ---- docs/openapi/${file} ----\n${generator.order.join('\n\n')}`);
}

const header = [
    '// Generated by scripts/generate-request-schemas.mjs from docs/openapi. Do not edit by hand.',
    '// Regenerate with: node scripts/generate-request-schemas.mjs',
    omittedPatterns.length
        ? `// Patterns JavaScript cannot compile were omitted at: ${omittedPatterns.join(', ')}`
        : '// All documented patterns compiled as anchored JavaScript regular expressions.',
    "import { z } from 'zod';",
].join('\n');

const content = `${header}\n\n${sections.join('\n\n')}\n`;

if (process.argv.includes('--check')) {
    let current = '';
    try {
        current = readFileSync(outFile, 'utf8');
    } catch {
        // missing file is stale
    }
    if (current !== content) {
        console.error('❌ src/omadaClient/requestSchemas.ts is stale. Run: node scripts/generate-request-schemas.mjs');
        process.exit(1);
    }
    console.log('✅ Generated request schemas are up to date.');
} else {
    writeFileSync(outFile, content);
    console.log(`Wrote ${outFile}${omittedPatterns.length ? ` (${omittedPatterns.length} pattern(s) omitted)` : ''}`);
}
