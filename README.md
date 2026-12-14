# Safe Omada MCP

<img src="assets/icon.png" alt="Safe Omada MCP" width="96" height="96" />

[![CI](https://github.com/gaspareduard/Omada-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/gaspareduard/Omada-mcp/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/safe-omada-mcp)](https://www.npmjs.com/package/safe-omada-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js 24+](https://img.shields.io/badge/node-24%2B-green)](https://nodejs.org)

Security-focused MCP server for TP-Link Omada Open API workflows.

## At a Glance

- Production-safe baseline uses `stdio`
- Omada credentials are environment-only
- Capability profiles and category gating control what tools are exposed
- HTTP remains in the codebase only as an explicitly unsafe, lab-only path
- Uses documented Open API routes; controller/device validation is operation-specific (see [support matrix](docs/support-matrix.md))

## 0.20 release candidate

This branch prepares `0.20.0-rc.1`: the tools validated on the 6.3.0.111 lab controller since `0.19.0-rc.2` (switch QoS, routing, ARP detection and DHCP snooping; AP VLAN, LAG, interference detection and WLAN optimization; certificate profiles; Intelli Recover; LAN network checks and more, listed in the [changelog](CHANGELOG.md)) and a working `safe-omada-mcp` command for npm installs. Write previews, compact discovery, diagnostics and reliability changes are described in the [migration guide](docs/operations/0.19-migration.md). Gateway writes still await an adopted gateway in the lab, so this is a prerelease; `latest` remains the existing stable version.

Each GitHub release attaches the npm tarball and its SHA-256 checksum. To install a release on another machine with Node.js 24:

```bash
npm install -g https://github.com/<owner>/Omada-mcp/releases/download/v0.20.0-rc.1/safe-omada-mcp-0.20.0-rc.1.tgz
```

The MCP client then runs `safe-omada-mcp` with the Omada variables below in its environment.

## Quick Start

### Option 1: Use with Claude Desktop via Docker

1. Pull or build an image:

   ```bash
   docker pull ghcr.io/gaspareduard/omada-mcp:latest
   ```

   If you do not publish an image yet, build locally instead:

   ```bash
   npm run docker:build
   ```

2. Edit your Claude Desktop MCP config:
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`

3. Add the server entry:

   ```json
   {
     "mcpServers": {
       "safe-omada": {
         "command": "docker",
         "args": [
           "run",
           "-i",
           "--rm",
           "-e", "OMADA_BASE_URL=https://your-omada-controller.local",
           "-e", "OMADA_CLIENT_ID=your-client-id",
           "-e", "OMADA_CLIENT_SECRET=your-client-secret",
           "-e", "OMADA_OMADAC_ID=your-omadac-id",
           "-e", "OMADA_SITE_ID=your-site-id",
           "-e", "OMADA_STRICT_SSL=true",
           "ghcr.io/gaspareduard/omada-mcp:latest"
         ]
       }
     }
   }
   ```

4. Restart Claude Desktop and verify the server by listing sites or devices.

### Option 2: Run the container directly

```bash
docker run --rm -it \
  --env-file .env \
  ghcr.io/gaspareduard/omada-mcp:latest
```

### Option 3: Run locally for development

```bash
npm install
npm run build
npm start
```

## Configuration

The server reads configuration from environment variables. See `.env.example` for the complete reference.

### Required Omada Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `OMADA_BASE_URL` | Yes | - | Base URL of the Omada controller |
| `OMADA_CLIENT_ID` | Yes | - | OAuth client ID from Omada Platform Integration |
| `OMADA_CLIENT_SECRET` | Yes | - | OAuth client secret |
| `OMADA_OMADAC_ID` | Yes | - | Omada controller ID (`omadacId`) |
| `OMADA_SITE_ID` | No | - | Optional default site ID. When omitted and no tool-level site ID is supplied, a single available site is selected automatically; zero or multiple sites return an error. |
| `OMADA_STRICT_SSL` | No | `true` | Enforce TLS certificate validation |
| `OMADA_CA_FILE` | No | - | PEM private CA bundle path; retains hostname verification. Mount the file read-only in Docker. |
| `OMADA_UPLOAD_DIR` | No | - | Absolute path of a directory the certificate upload tools may read files from (required for private keys). Paths outside it are refused. Mount it read-only in Docker. |
| `OMADA_TIMEOUT` | No | `30000` | HTTP timeout in milliseconds |

### Capability and Logging

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `OMADA_CAPABILITY_PROFILE` | No | `safe-read` | Built-in profile: `safe-read`, `ops-write`, `admin`, `compatibility` |
| `OMADA_TOOL_CATEGORIES` | No | profile default | Explicit category override; recovery requires `recovery:rw` |
| `OMADA_CATALOG_MODE` | No | `standard` | `standard` tools or `compact` discovery/dispatch |
| `OMADA_INCLUDE_DEPRECATED` | No | `false` | Include deprecated aliases |
| `OMADA_ALLOW_TOOL_HEADERS` | No | `false` | Expose only bounded `X-Request-ID` / `X-Correlation-ID` headers |
| `MCP_SERVER_LOG_LEVEL` | No | `info` | `debug`, `info`, `warn`, `error` |
| `MCP_SERVER_LOG_FORMAT` | No | `plain` | `plain`, `json`, or `gcp-json` |

### Capability Profiles

| Profile | Intended use |
| --- | --- |
| `safe-read` | Default read-only operational visibility |
| `ops-write` | Client operations and maintenance writes, excluding recovery |
| `admin` | All implemented categories except recovery |
| `compatibility` | Deprecated alias for `admin`; no private API fallback |

`OMADA_TOOL_CATEGORIES` replaces profile defaults. Restore tools require explicit `recovery:rw`; neither `admin`, `compatibility`, nor `all:rw` grants recovery.

### Mutation previews and recovery

Writes default to `dryRun: true`. Review the preview and explicitly pass `dryRun: false` to apply. `submitted` means the controller accepted a request; only `verified` indicates a matching readback. See the [0.19 migration guide](docs/operations/0.19-migration.md) for verification limits and partial outcomes.

Restore tools also require `confirmDangerous: true`. This is an argument check, not enforced human approval or a stateful second-call protocol. Configure approvals in the MCP host and grant `recovery:rw` only when recovery is intended.

### Site templates

About 190 site setting tools (SSIDs and WLAN groups, profiles, firewall, routing, network services and more) also accept `siteTemplateId` in place of `siteId`; the call then reads or changes that site template instead of a site. A tool offers the option only when every controller route it uses has a site template version in the official spec, and while it runs every request must target that template, so anything else is refused before it is sent. Tools refuse arguments they do not declare, so `siteTemplateId` on a device or client tool is an error, never a change to the default site. The controller pushes template changes to bound sites; `syncSitesWithTemplate` re-applies the template and discards site overrides. Known 6.3 limitation: updating a rate limit profile in a template fails with errorCode -1 (creating and deleting work).

### Optional HTTP Lab Mode

HTTP is **not** part of the supported production baseline.

It only starts when both of these are set:
- `MCP_SERVER_USE_HTTP=true`
- `MCP_UNSAFE_ENABLE_HTTP=true`

Use it only for local lab/debug scenarios.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MCP_SERVER_USE_HTTP` | No | `false` | Legacy lab-only switch |
| `MCP_UNSAFE_ENABLE_HTTP` | No | `false` | Explicit acknowledgement required |
| `MCP_HTTP_PORT` | No | `3000` | HTTP port |
| `MCP_HTTP_BIND_ADDR` | No | `127.0.0.1` | Loopback bind address only (`127.0.0.1` or `::1`) |
| `MCP_HTTP_PATH` | No | `/mcp` | MCP endpoint path |
| `MCP_HTTP_ENABLE_HEALTHCHECK` | No | `true` | Enable health check |
| `MCP_HTTP_HEALTHCHECK_PATH` | No | `/healthz` | Health check path |
| `MCP_HTTP_ALLOW_CORS` | No | `true` | Enable CORS |
| `MCP_HTTP_ALLOWED_ORIGINS` | No | `127.0.0.1, localhost` | Allowed origins |
| `MCP_HTTP_NGROK_ENABLED` | No | `false` | Legacy placeholder; disabled in safe baseline |
| `MCP_HTTP_NGROK_AUTH_TOKEN` | No | - | Legacy placeholder |

## Development and Validation

### Common Commands

| Task | Command |
| --- | --- |
| Run dev server | `npm run dev` |
| Build | `npm run build` |
| Lint + type-check | `npm run check` |
| Unit tests | `npm test` |
| Coverage gates | `npm run test:coverage` |
| Symlink integrity | `npm run symlinks:check` |
| README/tool sync | `node scripts/check-readme-sync.mjs` |
| Tool/test mapping | `node scripts/check-tool-tests.mjs` |

### Inspector

Use the MCP Inspector when you want to test the built server interactively:

```bash
npm run inspector
npm run inspector:build
```

## Project Notes

- The safe baseline is `stdio` first.
- HTTP remains a legacy, explicitly unsafe lab path.
- The repo includes `docs/openapi/` as the implementation reference for Omada endpoints.
- README tool tables below are kept in sync with the registered MCP tools.

## Tools

### 0.19 workflows and discovery

| Tool | Description |
| --- | --- |
| `getWifiHealthSummary` | Composes dashboard, channel, interference and retry evidence with timestamps, missing sections and bounded review heuristics. Read-only. |
| `diagnoseLogs` | Reads recent event, alert and audit pages plus log settings; distinguishes unavailable data from empty results and reports incomplete history. |
| `diagnoseCameraConnectivity` | Resolves a camera client and reads its detail/session evidence; reports missing data and network drilldowns without claiming to diagnose Frigate inference. |
| `setApRadio` | Previews or updates one supported AP band with advertised channel/width validation, preserved sibling settings and bounded readback verification. |
| `updateSsid` | Previews or updates SSID name, broadcast visibility, guest status or sharing policy while preserving required security fields, by WLAN group or, without `wlanId`, by site. Broadcast visibility is not SSID enable/disable. |
| `setSwitchPorts` | Previews or updates name, status, PoE, profile or override for 1–32 explicit ports. Checks existence, guards known LAG disruption and reports per-port verification/partial completion. 6.3 cannot bind the built-in Disable profile; use the status operation. |
| `searchOperations` | Searches only enabled operations by name, description or category. |
| `describeOperation` | Returns an enabled operation's exact argument schema and permission. |
| `getServerCapabilities` | Reports version, effective catalog, profile and validation limits. |
| `callOperation` | Compact mode only: invokes an enabled operation through its existing schema and handler. |


Each category below is collapsed by default. Click to expand and see the full tool list, split into read and write tools.

---

### Network configuration writes

Create, update and delete the objects needed for VLAN segmentation and day-to-day network changes: LAN networks, switch port profiles, WLAN groups and SSIDs, IP/MAC groups, mDNS, NAT, routing, DNS, filtering, VPN, and device/client actions. Combined with the ACL and switch-port tools above, these cover the networking workflows of the UniFi MCP server for Omada.

Every write previews by default (`dryRun` omitted or `true`), validates its payload against strict schemas generated from the official OpenAPI specs (`scripts/generate-request-schemas.mjs`), sends at most one write with `dryRun: false`, and then reads the controller back. Results report `verified`, `mismatch`, `unknown` or `unverifiable`, or `submitted` for one-shot commands with no readable end state. Secrets such as PSKs, DDNS passwords and WireGuard private keys are write-only; they are listed in `notVerifiedFields` and are redacted from output. Controller rejections are returned with their Omada error code. Enable a group with `OMADA_TOOL_CATEGORIES`, for example `network-lan:rw,wireless-ssid:rw,profiles:rw`.

#### VLANs, port profiles and Wi-Fi segmentation

| Tool | Description | Category |
| --- | --- | --- |
| `createGroupProfile` | Create an IP, IP-port, MAC, IPv6, country, or domain group used as a source/destination in ACLs, policy routes, URL filters and MAC filters (UniFi firewall/client groups). | `profiles:rw` |
| `updateGroupProfile` | Replace an existing group profile. Every ACL or rule that references the group changes behaviour immediately. | `profiles:rw` |
| `deleteGroupProfile` | Delete a custom group profile. Built-in groups are refused; the controller also refuses groups still referenced by rules. | `profiles:rw` |
| `createMdnsRule` | Create an mDNS (Bonjour) reflector rule so services such as AirPlay or Chromecast in one VLAN are discoverable from another. | `network-services:rw` |
| `updateMdnsRule` | Replace an existing mDNS rule, e.g. to enable/disable it or change which networks are bridged. | `network-services:rw` |
| `deleteMdnsRule` | Delete an mDNS rule by ID. Cross-VLAN service discovery it provided stops. | `network-services:rw` |
| `createLanProfile` | Create a switch port profile (native VLAN, tagged VLANs, isolation, PoE, STP). Assign it to ports with setSwitchPorts. | `network-lan:rw` |
| `createSwitchProfile` | Create a switch port profile (v2); network fields need vlanConfigEnable. Preview by default, readback verified. | `network-lan:rw` |
| `updateSwitchProfile` | Change a custom switch port profile (v2), keeping the fields left out; built-in profiles are refused. | `network-lan:rw` |
| `deleteSwitchProfile` | Delete a custom switch port profile (v2); built-in profiles are refused. | `network-lan:rw` |
| `createVlanNetworks` | Create one VLAN-only network per VLAN in a list (2-4094, at most 100), refusing VLANs already in use. | `network-lan:rw` |
| `setNetworkIsolation` | Isolate LAN networks from the other networks, or lift it, for several networks at once. | `network-lan:rw` |
| `updateLanProfile` | Replace an existing switch port profile. Every port using the profile is re-provisioned and may briefly lose connectivity. | `network-lan:rw` |
| `deleteLanProfile` | Delete a custom switch port profile. System profiles are refused. | `network-lan:rw` |
| `createWlanGroup` | Create a WLAN group (a set of SSIDs that APs can be assigned to with setApConfig configType wlan-group; UniFi AP groups). | `wireless-ssid:rw` |
| `updateWlanGroup` | Rename an existing WLAN group. | `wireless-ssid:rw` |
| `deleteWlanGroup` | Delete a WLAN group. The primary group is refused; the controller refuses groups still assigned to APs. | `wireless-ssid:rw` |
| `createSsid` | Create an SSID in a WLAN group, optionally mapped to a VLAN for segmentation. APs using the group start broadcasting it after provisioning, which can briefly interrupt their radios. | `wireless-ssid:rw` |
| `createPortal` | Create a captive portal; a disabled portal keeps only its name. | `profiles:rw` |
| `updatePortal` | Change a portal; unlisted fields and the page customization are kept. | `profiles:rw` |
| `deletePortal` | Delete a captive portal. | `profiles:rw` |
| `createPpskProfile` | Create a private-PSK profile with manual or generated PSKs. | `profiles:rw` |
| `updatePpskProfile` | Change a PPSK profile; existing PSKs are kept unless replaced. | `profiles:rw` |
| `deletePpskProfile` | Delete a PPSK profile. | `profiles:rw` |
| `uploadCaCertFile` | Upload a CA certificate (PEM text, base64 DER, or a file in `OMADA_UPLOAD_DIR`) and return its file id. | `profiles:rw` |
| `uploadClientCertFile` | Upload a client certificate (PEM text, base64 DER, or a file in `OMADA_UPLOAD_DIR`) and return its file id. | `profiles:rw` |
| `uploadClientPrivateKeyFile` | Upload a client private key from a file in `OMADA_UPLOAD_DIR`; the key is never a tool argument. | `profiles:rw` |
| `createCertProfile` | Create a CA or client certificate profile from uploaded file ids. | `profiles:rw` |
| `updateCertProfile` | Rename a certificate profile or point it at new files; its type cannot change. | `profiles:rw` |
| `deleteCertProfile` | Delete a certificate profile and its files. | `profiles:rw` |
| `deleteCertProfileFile` | Delete an uploaded certificate file that no profile uses. | `profiles:rw` |
| `addPpskEntries` | Add PSK entries to a PPSK profile. | `profiles:rw` |
| `deletePpskEntries` | Delete PSK entries from a PPSK profile by name. | `profiles:rw` |
| `refreshTopology` | Ask the controller to rediscover the site topology. | `insights:rw` |
| `setTopologyRootNode` | Choose the root device of the topology map, or automatic discovery. | `insights:rw` |
| `reorderReportTabs` | Set the order of network report tabs (complete list, cards kept). | `dashboard:rw` |
| `setSessionLimit` | Turn gateway session limiting on or off. | `network-services:rw` |
| `createSessionLimitRule` | Create a session limit rule. | `network-services:rw` |
| `updateSessionLimitRule` | Change a session limit rule; unlisted fields are kept. | `network-services:rw` |
| `deleteSessionLimitRule` | Delete a session limit rule. | `network-services:rw` |
| `reorderSessionLimitRules` | Set the order of session limit rules (complete list). | `network-services:rw` |
| `setBandwidthControl` | Change gateway bandwidth control and its threshold. | `network-services:rw` |
| `reorderBandwidthControlRules` | Set the order of bandwidth control rules (complete list). | `network-services:rw` |
| `setLldpSetting` | Turn LLDP on or off for the site devices. | `network-services:rw` |
| `setSiteRemoteLogging` | Change the syslog target of the site devices. | `network-services:rw` |
| `setSshSetting` | Change device SSH access, port and layer-3 reachability. | `network-services:rw` |
| `reorderPolicyRoutes` | Set the order of policy routes (complete list). | `network-routing:rw` |
| `setMacAuthSetting` | Change MAC-based authentication for SSIDs. | `wireless-auth:rw` |
| `setMacFilteringGeneralSetting` | Change gateway MAC filtering mode and directions. | `wireless-auth:rw` |
| `setEapDot1xSetting` | Change EAP 802.1X authentication. | `wireless-auth:rw` |
| `setDnsCacheSetting` | Turn the gateway DNS cache on or off and set its TTL. | `network-lan:rw` |
| `clearDnsCache` | Clear the cached DNS records of the site gateway. | `network-lan:rw` |
| `setDnsProxy` | Change the DNS proxy: DNSSEC, DNS over HTTPS/TLS or DNS override. | `network-lan:rw` |
| `setIpMacBindingGeneralSetting` | Turn IP-MAC binding enforcement on or off for LANs and WANs. | `network-lan:rw` |
| `createLanMulticast` | Create an IGMP or MLD snooping configuration. | `network-lan:rw` |
| `updateLanMulticast` | Change a multicast snooping configuration; unlisted fields are kept. | `network-lan:rw` |
| `deleteLanMulticast` | Delete a multicast snooping configuration. | `network-lan:rw` |
| `createApOuiRule` | Create an AP OUI-based VLAN rule for SSIDs. | `network-lan:rw` |
| `updateApOuiRule` | Change an AP OUI-based VLAN rule; unlisted fields are kept. | `network-lan:rw` |
| `deleteApOuiRule` | Delete an AP OUI-based VLAN rule. | `network-lan:rw` |
| `createSslVpnLockedTunnel` | Lock SSL VPN access for a user name or IP for some minutes. | `vpn:rw` |
| `updateSslVpnLockedTunnel` | Change a locked SSL VPN tunnel, usually its lock time. | `vpn:rw` |
| `deleteSslVpnLockedTunnels` | Unlock SSL VPN tunnels by ID. | `vpn:rw` |
| `resetFirewallSetting` | Reset firewall timeouts and flags to the defaults; reports the setting after. | `firewall-acl:rw` |
| `createGatewayQosClassRule` | Create a gateway QoS class rule (IP groups, DSCP, service, class 1-3). Preview by default, readback verified. | `firewall-traffic:rw` |
| `updateGatewayQosClassRule` | Change a gateway QoS class rule, keeping the fields left out. | `firewall-traffic:rw` |
| `deleteGatewayQosClassRule` | Delete a gateway QoS class rule. | `firewall-traffic:rw` |
| `setTagOutboundTraffic` | Set gateway outbound DSCP tagging per QoS class; classes left out keep their settings. | `firewall-traffic:rw` |
| `resetAttackDefenseSetting` | Reset flood and scan protection to the defaults, verified against them. | `firewall-traffic:rw` |
| `setUrlFilterGlobalSetting` | Change the content filter block page and safe search. | `firewall-traffic:rw` |
| `reorderUrlFilterRules` | Set the order of the gateway or AP URL filter rules (complete list). | `firewall-traffic:rw` |
| `reorderAcls` | Set the order of gateway, switch or EAP ACLs (complete list). | `firewall-acl:rw` |
| `reorderGatewayCustomAcls` | Set the order of gateway custom ACLs (complete list). | `firewall-acl:rw` |
| `clearAclHitCounts` | Reset gateway or gateway custom ACL hit counters. | `firewall-acl:rw` |
| `createGatewayCustomAcl` | Create a gateway custom ACL from addresses and subnets. | `firewall-acl:rw` |
| `updateGatewayCustomAcl` | Change a gateway custom ACL; unlisted fields are kept. | `firewall-acl:rw` |
| `setGatewayCustomAclsState` | Turn listed gateway custom ACLs or their logging on or off. | `firewall-acl:rw` |
| `deleteGatewayCustomAcls` | Delete gateway custom ACLs by ID. | `firewall-acl:rw` |
| `setWirelessIdsConfig` | Change wireless IDS status, level and detections; level only changes while enabled. | `security-wids:rw` |
| `setWirelessIpsConfig` | Change wireless IPS; disabling also turns off deauthentication and dynamic blocking. | `security-wids:rw` |
| `createIpsAllowEntry` | Exempt an IP, LAN network or subnet from gateway IPS blocking. | `firewall-ids:rw` |
| `updateIpsAllowEntry` | Change an IPS allow list entry; unlisted fields are kept. | `firewall-ids:rw` |
| `deleteIpsAllowEntry` | Delete an IPS allow list entry. | `firewall-ids:rw` |
| `deleteIpsBlockEntry` | Delete an IPS block list entry. | `firewall-ids:rw` |
| `updateIpsSignature` | Change an IPS signature suppression (all traffic or tracked IPs/subnets). | `firewall-ids:rw` |
| `deleteIpsSignature` | Delete an IPS signature suppression. | `firewall-ids:rw` |
| `blockCountry` | Block a country on the given sites, verified per site. | `security-threat:rw` |
| `unblockCountry` | Stop blocking a country on the given sites. | `security-threat:rw` |
| `createRadiusProfile` | Create a RADIUS profile; server passwords are redacted in responses. | `auth-profiles:rw` |
| `updateRadiusProfile` | Change listed RADIUS profile fields; the rest, passwords included, is kept. Built-in profile refused. | `auth-profiles:rw` |
| `deleteRadiusProfile` | Delete a RADIUS profile; the built-in profile is refused. | `auth-profiles:rw` |
| `createLdapProfile` | Create an LDAP profile; the bind password is redacted in responses. | `auth-profiles:rw` |
| `updateLdapProfile` | Change listed LDAP profile fields; the rest, the bind password included, is kept. | `auth-profiles:rw` |
| `deleteLdapProfile` | Delete an LDAP profile. | `auth-profiles:rw` |
| `createRadiusUser` | Create a built-in RADIUS server user (password or MAC auth). | `auth-profiles:rw` |
| `updateRadiusUser` | Change listed built-in RADIUS user fields; the password is kept unless changed. | `auth-profiles:rw` |
| `deleteRadiusUser` | Delete a built-in RADIUS server user. | `auth-profiles:rw` |
| `setRadiusServer` | Change the controller built-in RADIUS server; other fields only persist while it is enabled. | `auth-profiles:rw` |
| `createApGroup` | Create an AP group, optionally moving APs into it. SSIDs are broadcast per AP group. | `wireless-ssid:rw` |
| `updateApGroup` | Rename an AP group and add or remove APs. | `wireless-ssid:rw` |
| `deleteApGroup` | Delete an AP group; the default group is refused. | `wireless-ssid:rw` |
| `setSsidApGroups` | Set the AP groups an SSID is broadcast on (replaces the list). | `wireless-ssid:rw` |
| `setSsidConfig` | Change one SSID section by ID: band steering, Option 82, enable, Hotspot 2.0, load balance, MAC filter, multicast, rate control, rate limits, Wi-Fi Calling, WLAN schedule. | `wireless-ssid:rw` |
| `deleteSsid` | Delete an SSID by WLAN group or, without `wlanId`, by site. Clients connected to it are disconnected. | `wireless-ssid:rw` |
| `createSiteSsid` | Create an SSID for the site (v2) on every AP group or on chosen AP groups, without picking a WLAN group. | `wireless-ssid:rw` |
| `createLanNetwork` | Create a LAN network / VLAN (gateway interface with subnet and DHCP, or a switch-only VLAN) for segmentation. Gateways and switches re-provision. | `network-lan:rw` |
| `updateLanNetwork` | Replace an existing LAN network (subnet, DHCP, VLAN, interfaces). Clients on the network can lose connectivity while devices re-provision. | `network-lan:rw` |
| `deleteLanNetwork` | Delete a LAN network. The primary network is refused; clients on the network lose connectivity. | `network-lan:rw` |
| `listMdnsRules` | List mDNS (Bonjour) reflector rules: which Bonjour services (listMdnsProfile) are bridged between which networks or VLANs. Returns every page. | `network-services:r` |

#### NAT and routing

| Tool | Description | Category |
| --- | --- | --- |
| `createStaticRoute` | Create a gateway static route to one or more destination subnets. Create it with status:false first if you want to review it before it takes effect. | `network-routing:rw` |
| `updateStaticRoute` | Replace an existing static route, e.g. to enable/disable it or change its next hop. Changes affect live routing. | `network-routing:rw` |
| `deleteStaticRoute` | Delete a static route by ID. Traffic to its destinations falls back to other routes. | `network-routing:rw` |
| `createPolicyRoute` | Create a gateway policy-based route that steers matching traffic out of a chosen WAN or VPN (equivalent to UniFi traffic routes). | `network-routing:rw` |
| `updatePolicyRoute` | Replace an existing policy route, e.g. to enable/disable it or retarget the WAN/VPN. | `network-routing:rw` |
| `deletePolicyRoute` | Delete a policy route by ID. | `network-routing:rw` |
| `createPortForwardingRule` | Create a gateway port forwarding (DNAT) rule exposing a LAN host to the WAN. Exposes services to the internet when enabled; create with status:false to stage it. | `network-nat:rw` |
| `updatePortForwardingRule` | Replace an existing port forwarding rule, e.g. to enable/disable it or change ports. | `network-nat:rw` |
| `deletePortForwardingRule` | Delete a port forwarding rule by ID. | `network-nat:rw` |
| `createOneToOneNat` | Create a one-to-one (static) NAT rule on the gateway. Enabled rules expose the internal host; create with status:false to stage it. | `network-nat:rw` |
| `updateOneToOneNat` | Replace an existing one-to-one NAT rule. | `network-nat:rw` |
| `deleteOneToOneNat` | Delete a one-to-one NAT rule by ID. | `network-nat:rw` |

#### DNS and gateway services

| Tool | Description | Category |
| --- | --- | --- |
| `createLanDnsRule` | Create a LAN DNS rule (local DNS record: A/AAAA answer, CNAME, or conditional forward) served by the gateway to the selected LAN networks. | `network-lan:rw` |
| `updateLanDnsRule` | Replace an existing LAN DNS rule. The preview lists fields that differ from the current rule. | `network-lan:rw` |
| `deleteLanDnsRule` | Delete a LAN DNS rule by ID. | `network-lan:rw` |
| `createDdnsEntry` | Create a dynamic DNS entry that keeps a hostname pointed at a gateway WAN address. | `network-services:rw` |
| `updateDdnsEntry` | Replace an existing dynamic DNS entry. The provider password must be resent because reads never return it. | `network-services:rw` |
| `deleteDdnsEntry` | Delete a dynamic DNS entry by ID. | `network-services:rw` |
| `setUpnpSetting` | Enable or disable UPnP on the gateway. Enabling UPnP lets LAN devices open inbound ports automatically. | `network-services:rw` |
| `setAlgSetting` | Enable or disable gateway application layer gateways (FTP, H.323, PPTP, SIP, IPsec passthrough). | `network-services:rw` |
| `setSnmpSetting` | Enable or disable SNMPv1/v2c and SNMPv3 on site devices. The community string and v3 password are write-only and are not verified by readback; 6.3 requires them to mix letters, digits and a special character with no character repeated back to back. | `network-services:rw` |

#### Filtering and threat management

| Tool | Description | Category |
| --- | --- | --- |
| `createUrlFilterRule` | Create a gateway or AP URL/content filtering rule that blocks or allows URLs, keywords or categories for chosen networks, IP groups or SSIDs. | `firewall-acl:rw` |
| `updateUrlFilterRule` | Replace an existing URL filtering rule, e.g. to enable/disable it. | `firewall-acl:rw` |
| `deleteUrlFilterRule` | Delete a URL filtering rule by ID. | `firewall-acl:rw` |
| `createMacFilter` | Create a gateway MAC filtering allow/deny entry (UniFi MAC ACL). Takes effect when MAC filtering is enabled (getMacFilteringGeneralSetting); a deny entry blocks the listed devices. | `wireless-auth:rw` |
| `updateMacFilter` | Replace an existing MAC filtering entry. | `wireless-auth:rw` |
| `deleteMacFilter` | Delete a MAC filtering entry by ID. | `wireless-auth:rw` |
| `setAttackDefenseSetting` | Update gateway attack and DoS defense (flood limits, scan/ping-of-death protection, WAN ping blocking). | `firewall-traffic:rw` |
| `setIpsConfig` | Enable or disable gateway IDS/IPS (threat management). Inspection adds gateway load and can reduce throughput. | `firewall-ids:rw` |

#### VPN

| Tool | Description | Category |
| --- | --- | --- |
| `updateSiteToSiteVpn` | Modify a site-to-site VPN, e.g. status:false to disable the tunnel. Tunnel traffic stops while it is down. | `vpn:rw` |
| `deleteSiteToSiteVpn` | Delete a site-to-site VPN. Traffic between the sites stops. | `vpn:rw` |
| `updateClientToSiteVpnServer` | Modify a client-to-site (remote access) VPN server, e.g. disable it. Connected remote users are dropped. | `vpn:rw` |
| `deleteClientToSiteVpnServer` | Delete a client-to-site VPN server. Remote users can no longer connect. | `vpn:rw` |
| `updateClientToSiteVpnClient` | Modify a gateway VPN client connection (the gateway dialing out to a VPN provider), e.g. disable it. | `vpn:rw` |
| `deleteClientToSiteVpnClient` | Delete a gateway VPN client connection. Policy routes using it stop working. | `vpn:rw` |
| `updateWireguard` | Replace a WireGuard interface, e.g. to enable/disable it or change its listen port. Peers reconnect. | `vpn:rw` |
| `deleteWireguard` | Delete a WireGuard interface. Its peers can no longer connect. | `vpn:rw` |
| `deleteWireguardPeer` | Delete a WireGuard peer. That remote device can no longer connect. | `vpn:rw` |
| `createVpnUser` | Create a VPN user account for L2TP/PPTP, OpenVPN or SSL VPN (v3 route; servers optional). The password is write-only. | `vpn:rw` |
| `updateVpnUser` | Replace a VPN user account. The controller needs the complete account, including the password. | `vpn:rw` |
| `deleteVpnUser` | Delete a VPN user account; its active VPN sessions end. | `vpn:rw` |
| `createSslVpnResource` | Create an SSL VPN resource (IP subnet or domain, with optional protocol and ports). | `vpn:rw` |
| `updateSslVpnResource` | Modify an SSL VPN resource address, protocol or ports. Name and type cannot change. | `vpn:rw` |
| `deleteSslVpnResource` | Delete an SSL VPN resource; it leaves every resource group. | `vpn:rw` |
| `createSslVpnResourceGroup` | Create an SSL VPN resource group from resource IDs. | `vpn:rw` |
| `updateSslVpnResourceGroup` | Replace the resources of an SSL VPN resource group. Built-in Group_ALL/Group_LAN are refused. | `vpn:rw` |
| `deleteSslVpnResourceGroup` | Delete an SSL VPN resource group. Built-in Group_ALL/Group_LAN are refused. | `vpn:rw` |
| `createSslVpnUserGroup` | Create an SSL VPN user group that grants resource groups to its users. | `vpn:rw` |
| `updateSslVpnUserGroup` | Replace the resource groups or RADIUS/LDAP attribute of an SSL VPN user group. Name cannot change. | `vpn:rw` |
| `deleteSslVpnUserGroup` | Delete an SSL VPN user group. Omada 6.3 accepts this even while users belong to it. | `vpn:rw` |
| `createSslVpnLock` | Lock an SSL VPN username or source IP out for 1-1080 minutes. | `vpn:rw` |
| `updateSslVpnLock` | Change the lock time or target of an SSL VPN lock. | `vpn:rw` |
| `deleteSslVpnLock` | Remove an SSL VPN lock so the username or IP can connect again. | `vpn:rw` |
| `setEoGreTunnelConfig` | Enable, disable or change the site EoGRE tunnel. Fields left out are cleared. | `vpn:rw` |

#### Devices and clients

| Tool | Description | Category |
| --- | --- | --- |
| `setIotAgingTime` | Set how long an IoT device stays registered without reporting data. | `devices-general:rw` |
| `locateDevice` | Blink (or stop blinking) the locate LED of an adopted gateway, switch or AP so it can be found physically. Does not affect traffic. | `devices-general:rw` |
| `forceProvisionDevice` | Force the controller to re-push the full configuration to an adopted device. The device can restart services or radios and briefly drop connected clients. | `devices-general:rw` |
| `adoptDevice` | Adopt a pending (discovered, not yet managed) device into this site using its default login; devices with changed credentials must be adopted in the controller UI. The controller then provisions it with site configuration, which can reboot it. | `devices-general:rw` |
| `startDeviceOnlineUpgrade` | Upgrade one adopted device to the latest firmware the controller offers online. Refused when getFirmwareInfo reports no newer version. The device reboots and its clients lose connectivity for several minutes. | `devices-general:rw` |
| `recoverSwitchPortPoe` | Power-cycle PoE on switch ports (PoE recovery) to reboot powered devices such as cameras or APs. Connected devices lose power and connectivity until they boot. | `devices-switch:rw` |
| `createSwitchPortTag` | Create a switch port label. | `devices-switch:rw` |
| `updateSwitchPortTag` | Rename a switch port label. | `devices-switch:rw` |
| `deleteSwitchPortTag` | Delete a switch port label; it is removed from every port. | `devices-switch:rw` |
| `setSwitchGeneralConfig` | Change a switch name, LED, device tags, location, jumbo frame or LAG hash settings (not the SDM template). | `devices-switch:rw` |
| `startSwitchCableTest` | Start a cable diagnostic; the uplink and ports with devices are refused unless allowDisruption is true. | `devices-switch:rw` |
| `cancelSwitchCableTest` | Cancel a running cable test. | `devices-switch:rw` |
| `clearSwitchPortCounters` | Reset the traffic and error counters of switch ports. | `devices-switch:rw` |
| `setSwitchQosMode` | Switch the site between profile-based switch QoS and QoS rules. Every switch re-provisions its QoS. | `devices-switch:rw` |
| `createSwitchQosRule` | Create a switch QoS rule (by network, port or custom match) that sets the queue and optional DSCP remark; switches that fail to apply it are reported. | `devices-switch:rw` |
| `updateSwitchQosRule` | Replace a switch QoS rule, keeping its position. | `devices-switch:rw` |
| `setSwitchQosRuleStatus` | Enable or disable one switch QoS rule. | `devices-switch:rw` |
| `reorderSwitchQosRules` | Set the evaluation order of all switch QoS rules, verified by readback. | `devices-switch:rw` |
| `deleteSwitchQosRule` | Delete a switch QoS rule. | `devices-switch:rw` |
| `setSwitchQosDscpMapping` | Change the queue each DSCP value lands in; all eight queues and every value 0-63 are required. | `devices-switch:rw` |
| `setSwitchQosQueueScheduling` | Change the scheduling type and weight of the eight switch QoS queues. | `devices-switch:rw` |
| `setArpDetectionStatus` | Turn switch ARP detection (DAI and IP source guard) on or off for the site. | `devices-switch:rw` |
| `createArpDetection` | Add the ARP detection entry of a switch, optionally with static IP-MAC-port bindings. | `devices-switch:rw` |
| `updateArpDetection` | Replace the ports (with their DAI/IP source guard function) or bindings of a switch ARP detection entry. | `devices-switch:rw` |
| `deleteArpDetection` | Delete the ARP detection entry of a switch. | `devices-switch:rw` |
| `setDhcpSnoopingStatus` | Turn switch DHCP snooping on or off for the site. | `devices-switch:rw` |
| `createDhcpSnooping` | Add the DHCP snooping entry of a switch with its ports. | `devices-switch:rw` |
| `updateDhcpSnooping` | Replace the ports of a switch DHCP snooping entry. | `devices-switch:rw` |
| `deleteDhcpSnooping` | Delete the DHCP snooping entry of a switch. | `devices-switch:rw` |
| `createSwitchStaticRoute` | Add a static route to a switch, checked for IP version; warns for enabled and default routes. | `devices-switch:rw` |
| `updateSwitchStaticRoute` | Replace a switch static route, including its status. | `devices-switch:rw` |
| `deleteSwitchStaticRoute` | Delete a switch static route. | `devices-switch:rw` |
| `createSwitchVrf` | Add a VRF to a switch; nothing is sent to switches that refuse the VRF list. | `devices-switch:rw` |
| `updateSwitchVrf` | Rename a switch VRF or turn its IPv6 on or off. | `devices-switch:rw` |
| `deleteSwitchVrf` | Delete a switch VRF. | `devices-switch:rw` |
| `createCliConfig` | Save a switch CLI configuration (inactive; applying it is not exposed), verified by readback. | `devices-switch:rw` |
| `updateCliConfig` | Change an inactive switch CLI configuration, keeping fields left out. | `devices-switch:rw` |
| `deleteCliConfig` | Delete one inactive switch CLI configuration. | `devices-switch:rw` |
| `setClientName` | Rename a client (its display name in the controller). Does not affect connectivity; 6.3 ignores an empty name, so set the client's hostName to go back. | `clients:rw` |
| `setClientLockToAp` | Pin a wireless client to specific APs (lock to AP) or remove the pin, e.g. to keep a static IoT device on its nearest AP. Locking to APs out of its range disconnects the client. | `clients:rw` |
| `authorizeHotspotClient` | Authorize a client on a hotspot (captive portal) network without it completing the portal, granting it internet access. The API reports acceptance only. | `clients:rw` |
| `unauthorizeHotspotClient` | Revoke hotspot (captive portal) authorization for a client; it must pass the portal again. The API reports acceptance only. | `clients:rw` |

#### Hotspot vouchers

| Tool | Description | Category |
| --- | --- | --- |
| `createVoucherGroup` | Create a batch of hotspot guest vouchers. | `hotspot-vouchers:rw` |
| `deleteVoucherGroup` | Delete a voucher group and revoke its unused vouchers. | `hotspot-vouchers:rw` |
| `listVoucherGroups` | List hotspot voucher groups with their code counts, limits and validity. Returns every page. | `hotspot-vouchers:r` |
| `getVoucherSummary` | All-time voucher counts, revenue and duration (current, in use, expired, unused, created). | `hotspot-vouchers:r` |
| `getVoucherGroupDetail` | Get a voucher group with its print pattern, counts and one page of vouchers (codes grant access). | `hotspot-vouchers:r` |
| `getVoucher` | Get one voucher with its code, status, limits and usage. | `hotspot-vouchers:r` |
| `listVoucherGroupOptions` | List voucher group names and IDs for filters (paginated). | `hotspot-vouchers:r` |
| `getVoucherGroupConfigLimit` | Get the maximum number of vouchers the site can hold. | `hotspot-vouchers:r` |
| `listVoucherCurrencies` | List the currency codes vouchers can be priced in. | `hotspot-vouchers:r` |
| `getVoucherGroupSummary` | Voucher counts, amount and duration of one group by status. | `hotspot-vouchers:r` |
| `listUnusedVoucherCodes` | List the unused voucher codes of a group, as printed. | `hotspot-vouchers:r` |
| `getPortalCandidates` | List the SSIDs and networks served by captive portals. | `hotspot-vouchers:r` |
| `getVoucherHistoryStatistics` | Voucher usage over a period (epoch seconds), all groups or one. | `hotspot-vouchers:r` |
| `getVoucherDurationDistribution` | Used vouchers by duration over a period, all groups or one. | `hotspot-vouchers:r` |
| `getVoucherPriceDistribution` | Used vouchers by unit price over a period, all groups or one. | `hotspot-vouchers:r` |
| `deleteVouchers` | Delete selected vouchers of a group by ID; every ID must belong to the group. | `hotspot-vouchers:rw` |
| `deleteVoucherGroups` | Delete several voucher groups and all their vouchers; only the listed IDs. | `hotspot-vouchers:rw` |
| `clearExpiredVouchers` | Delete the expired vouchers of the listed groups. | `hotspot-vouchers:rw` |
| `setVoucherGroupPattern` | Change how the vouchers of a group are printed (logo or title, SSIDs, limits, comments). | `hotspot-vouchers:rw` |
| `setVoucherCurrency` | Set the currency of voucher prices and statistics. | `hotspot-vouchers:rw` |

#### Hotspot users, operators and sessions

| Tool | Description | Category |
| --- | --- | --- |
| `listHotspotLocalUsers` | List hotspot local users. The controller returns passwords in clear text; this tool redacts them. | `hotspot-users:r` |
| `createHotspotLocalUser` | Create a hotspot local user for portal logins. The password is write-only and not verified by readback. | `hotspot-users:rw` |
| `updateHotspotLocalUser` | Replace a local user (enable, expiry, password, limits, portals); the username cannot change and at least one portal ID is required. | `hotspot-users:rw` |
| `deleteHotspotLocalUser` | Delete a hotspot local user. | `hotspot-users:rw` |
| `listHotspotOperators` | List hotspot operator accounts (passwords redacted). | `hotspot-users:r` |
| `createHotspotOperator` | Create a hotspot operator; the controller requires a complex password (e.g. with a special character). | `hotspot-users:rw` |
| `updateHotspotOperator` | Replace a hotspot operator (password, role, sites). | `hotspot-users:rw` |
| `deleteHotspotOperator` | Delete a hotspot operator. | `hotspot-users:rw` |
| `listHotspotAuthRecords` | List hotspot authentication records (client, auth type, traffic, session times). | `hotspot-portal:r` |
| `listAuthSurveys` | List authentication surveys (form authentication) with questions and answer counts. | `hotspot-portal:r` |
| `getAuthSurvey` | Get one authentication survey. | `hotspot-portal:r` |
| `listSurveyResults` | List the answers submitted to a survey (paginated). | `hotspot-portal:r` |
| `getSurveyResult` | Get one submitted survey answer. | `hotspot-portal:r` |
| `getHotspotLocalUser` | Get one hotspot local user. The password is masked. | `hotspot-portal:r` |
| `getHotspotOperator` | Get one hotspot operator. The password is masked. | `hotspot-portal:r` |
| `listHotspotRateLimitProfiles` | List the rate limit profiles available to hotspot vouchers and users. | `hotspot-portal:r` |
| `createAuthSurvey` | Create an authentication survey portal users answer before access. | `hotspot-portal:rw` |
| `updateAuthSurvey` | Replace an authentication survey. | `hotspot-portal:rw` |
| `deleteAuthSurvey` | Delete an authentication survey and its answers. | `hotspot-portal:rw` |
| `deleteSurveyResults` | Delete selected survey answers by ID. | `hotspot-portal:rw` |
| `deleteAuthedRecord` | Delete a hotspot authorization record; the client must pass the portal again. | `hotspot-portal:rw` |
| `deleteExpiredAuthedRecords` | Delete the expired authorization records of a period. | `hotspot-portal:rw` |
| `extendAuthedRecord` | Change how long an authorized hotspot client stays authorized. | `hotspot-portal:rw` |
| `deleteHotspotLocalUsers` | Delete several hotspot local users by ID. | `hotspot-portal:rw` |
| `clearLocalUserDynamicMac` | Forget the devices of a dynamic-MAC-binding local user. | `hotspot-portal:rw` |
| `disconnectHotspotAuthRecord` | Disconnect a hotspot-authenticated session; the client must pass the portal again. The API reports acceptance only. | `hotspot-portal:rw` |
| `getHotspotStatistics` | Hotspot dashboard statistics: recent connections and authentication-type distribution. | `hotspot-portal:r` |

#### Time ranges and port schedules

| Tool | Description | Category |
| --- | --- | --- |
| `createTimeRangeProfile` | Create a time range profile used by port/PoE schedules and rules. | `profiles:rw` |
| `updateTimeRangeProfile` | Replace a time range profile; everything referencing it follows the new windows. | `profiles:rw` |
| `deleteTimeRangeProfile` | Delete a time range profile not referenced by schedules or rules. | `profiles:rw` |
| `createPortSchedule` | Turn switch ports on only inside a time range profile. | `schedules:rw` |
| `updatePortSchedule` | Replace a port schedule (status, time range, ports). | `schedules:rw` |
| `deletePortSchedule` | Delete a port schedule. | `schedules:rw` |
| `createUpgradeSchedule` | Create a one-time or repeating firmware upgrade schedule; warns when enabled. | `schedules:rw` |
| `updateUpgradeSchedule` | Replace a firmware upgrade schedule. | `schedules:rw` |
| `deleteUpgradeSchedule` | Delete a firmware upgrade schedule. | `schedules:rw` |
| `createRebootSchedule` | Create a daily, weekly or monthly reboot schedule; warns when enabled. | `schedules:rw` |
| `updateRebootSchedule` | Replace a reboot schedule. | `schedules:rw` |
| `deleteRebootSchedule` | Delete a reboot schedule. | `schedules:rw` |

#### Profiles

| Tool | Description | Category |
| --- | --- | --- |
| `createRateLimitProfile` | Create a client rate limit profile with optional download/upload limits in Kbps. | `profiles:rw` |
| `updateRateLimitProfile` | Replace the name and limits of a rate limit profile; the built-in Default profile is refused. | `profiles:rw` |
| `deleteRateLimitProfile` | Delete a rate limit profile; the built-in Default profile is refused. | `profiles:rw` |
| `createServiceType` | Create a gateway QoS service type (TCP/UDP ports, ICMP type/code or IP protocol number). | `profiles:rw` |
| `updateServiceType` | Replace a gateway QoS service type; built-in types (ALL, FTP, SSH...) are refused. | `profiles:rw` |
| `deleteServiceType` | Delete a gateway QoS service type; built-in types are refused. | `profiles:rw` |
| `createMdnsProfile` | Create a Bonjour (mDNS) service with up to three service IDs such as _airplay._tcp.local. | `profiles:rw` |
| `updateMdnsProfile` | Replace a Bonjour service; built-in services are refused. | `profiles:rw` |
| `deleteMdnsProfile` | Delete a Bonjour service; built-in services are refused. | `profiles:rw` |
| `createApnProfile` | Create an APN profile for LTE/5G gateways (static or dynamic APN, PDP type, PAP/CHAP). | `profiles:rw` |
| `updateApnProfile` | Replace an APN profile; built-in APN profiles are refused. | `profiles:rw` |
| `deleteApnProfile` | Delete an APN profile; built-in APN profiles are refused. | `profiles:rw` |
| `createWifiCallingProfile` | Create a Wi-Fi calling profile with carriers and their ePDG servers. | `profiles:rw` |
| `copyWifiCallingProfile` | Copy a Wi-Fi calling profile, carriers included, under a new name. | `profiles:rw` |
| `updateWifiCallingProfile` | Replace the name, description and carriers of a Wi-Fi calling profile. | `profiles:rw` |
| `deleteWifiCallingProfile` | Delete a Wi-Fi calling profile. | `profiles:rw` |
| `createOuiProfile` | Create an OUI profile (manufacturer MAC prefixes) for OUI-based VLAN rules; OUIs are sent in upper case. | `wireless-auth:rw` |
| `updateOuiProfile` | Replace the name and OUIs of an OUI profile. | `wireless-auth:rw` |
| `deleteOuiProfile` | Delete an OUI profile. | `wireless-auth:rw` |

#### Site services and settings

| Tool | Description | Category |
| --- | --- | --- |
| `createPoeSchedule` | Power switch PoE ports only inside a time range profile. Rejects ports that do not supply PoE before sending. | `schedules:rw` |
| `updatePoeSchedule` | Replace a PoE schedule (status, time range, ports). Rejects ports that do not supply PoE before sending. | `schedules:rw` |
| `deletePoeSchedule` | Delete a PoE schedule; its ports return to always-on PoE. | `schedules:rw` |
| `createIpMacBinding` | Create a gateway IP-MAC (ARP) binding on a LAN network or WAN port. | `network-lan:rw` |
| `exportDhcpReservationToIpMacBinding` | Create an IP-MAC binding from a DHCP reservation, verified by readback; refused when the MAC already has one. | `network-lan:rw` |
| `updateIpMacBinding` | Replace an IP-MAC binding; fields left out, such as the description, are cleared. | `network-lan:rw` |
| `deleteIpMacBinding` | Delete an IP-MAC binding. | `network-lan:rw` |
| `createIotServer` | Create an IoT transport stream that APs send Bluetooth reports to. | `profiles:rw` |
| `updateIotServer` | Replace an IoT transport stream. | `profiles:rw` |
| `deleteIotServer` | Delete an IoT transport stream. | `profiles:rw` |
| `setIotRadioSetting` | Change the AP Bluetooth (IoT) radio setting; partial changes are merged over the current values. | `profiles:rw` |
| `setSiteMailServer` | Create or update the site mail server for alert emails; it cannot be removed through the Open API. | `profiles:rw` |
| `setSiteLed` | Turn the LEDs of every device in the site on or off. | `profiles:rw` |
| `setMulticastRateLimit` | Change the site multicast/broadcast rate limits; rates for disabled protocols are refused. | `profiles:rw` |
| `setSiteRememberSetting` | Turn "remember devices" on or off for the site. | `profiles:rw` |
| `setSpeedTestSetting` | Schedule automatic gateway speed tests or turn them off. | `profiles:rw` |
| `setPortalLogoutSetting` | Change the domain of the captive portal logout URL. | `profiles:rw` |
| `setIntelliRecoverSetting` | Turn automatic intelli-recover (PoE cycling of unreachable devices) on or off and set its intervals. | `profiles:rw` |
| `addIntelliRecoverDevices` | Add eligible devices to Intelli Recover monitoring (PoE power-cycle when unreachable), verified by readback. | `profiles:rw` |
| `removeIntelliRecoverDevices` | Remove devices from Intelli Recover monitoring. | `profiles:rw` |
| `addIntelliRecoverClients` | Add eligible clients to Intelli Recover monitoring, verified by readback. | `profiles:rw` |
| `removeIntelliRecoverClients` | Remove clients from Intelli Recover monitoring. | `profiles:rw` |

#### WLAN optimization and radio settings

WLAN optimization (RF planning) and RRM change AP channels, widths and power; previews show the current config, exclusions and run status first.

| Tool | Description | Category |
| --- | --- | --- |
| `setRoamingSetting` | Change fast, AI and non-stick roaming; partial changes are merged over the current values. | `wireless-radio:rw` |
| `setMeshSetting` | Change mesh, auto failover, connectivity detection and full-sector DFS; warns when mesh is turned off. | `wireless-radio:rw` |
| `setBandSteeringSetting` | Set band steering for multi-band SSIDs: disabled, prefer 5/6 GHz or balance. | `wireless-radio:rw` |
| `setBeaconControlSetting` | Change beacon interval, DTIM, RTS/fragmentation thresholds, probe responses and airtime fairness per band. | `wireless-radio:rw` |
| `setRrmSetting` | Turn automatic WLAN optimization (RRM) on or off, optionally inside or outside a time range. | `wireless-radio:rw` |
| `setRfPlanningConfig` | Choose what a WLAN optimization run deploys (channel, width, band, power), automatic or custom. | `wireless-radio:rw` |
| `setRfPlanningSchedule` | Schedule WLAN optimization daily, weekly or monthly, or turn the schedule off. | `wireless-radio:rw` |
| `addRfPlanningExcludedAps` | Keep the listed APs out of WLAN optimization. | `wireless-radio:rw` |
| `removeRfPlanningExcludedAps` | Include excluded APs in WLAN optimization again. | `wireless-radio:rw` |
| `startRfPlanning` | Start a WLAN optimization run; APs scan, then change channel, width and power. Refused while a run is in progress. | `wireless-radio:rw` |
| `startRrmOptimization` | Start an automatic WLAN optimization (RRM) run now on the RRM-capable APs. | `wireless-radio:rw` |
| `cancelRfPlanning` | Cancel the WLAN optimization run in progress. | `wireless-radio:rw` |
| `applyRfPlanningHistory` | Deploy a run's recommended config, or restore the config it replaced; verified on the run's current config. | `wireless-radio:rw` |
| `deleteRfPlanningHistory` | Delete WLAN optimization runs by id; no AP changes. | `wireless-radio:rw` |

#### Sites

| Tool | Description | Category |
| --- | --- | --- |
| `createSite` | Create a site (name, region, time zone, scenario, device account, tags, position). | `sites:rw` |
| `updateSite` | Change a site name, region, time zone, scenario, tags, NTP, DST, address or position. | `sites:rw` |
| `deleteSite` | Delete a site and all its configuration; refused while it has devices and for the OMADA_SITE_ID site. | `sites:rw` |
| `createSiteTag` | Create a site tag. | `sites:rw` |
| `updateSiteTag` | Rename a site tag. | `sites:rw` |
| `deleteSiteTag` | Delete a site tag; it is removed from every site. | `sites:rw` |
| `createScenario` | Create a custom site scenario. | `sites:rw` |
| `deleteScenario` | Delete a custom site scenario; built-in and in-use scenarios are refused. | `sites:rw` |
| `setSiteJumbo` | Set the jumbo frame size (1518-9216 bytes) of the switches in the site. | `sites:rw` |
| `setSiteLagHashAlgorithm` | Set how switches spread traffic over LAG members (MAC or IP based). | `sites:rw` |
| `setSiteDeviceAccount` | Change the device login (web UI and SSH) of every device in the site. The password is masked in results. | `sites:rw` |
| `createSiteTemplate` | Create a site template with optional setting modules. | `sites:rw` |
| `renameSiteTemplate` | Rename a site template. | `sites:rw` |
| `copySiteTemplate` | Copy a site template under a new name. | `sites:rw` |
| `deleteSiteTemplate` | Delete a site template; refused while sites are bound to it. | `sites:rw` |
| `createSiteFromTemplate` | Create a site bound to a site template. | `sites:rw` |
| `bindSiteToTemplate` | Bind a site to a template; the template settings replace the site settings. | `sites:rw` |
| `unbindSitesFromTemplate` | Unbind sites from a template; they keep their current settings. | `sites:rw` |
| `syncSitesWithTemplate` | Re-apply a template to bound sites, discarding their overrides. | `sites:rw` |

#### Controller settings

The controller, portal and upgrade port writes are not implemented on purpose: a wrong value cuts access to the controller.

| Tool | Description | Category |
| --- | --- | --- |
| `setClientActiveTimeout` | Set the minutes (3-10) without traffic before a client is marked inactive. | `controller:rw` |
| `setControllerRetention` | Change data retention through the controller-settings route. | `controller:rw` |
| `setDataRetention` | Change history data retention through the maintenance route. | `controller:rw` |
| `setDeviceAccessManagement` | Turn device web management (HTTP/HTTPS) and app discovery on or off. | `controller:rw` |
| `setUiInterface` | Change the UI time zone display and refresh rate; other UI fields are kept. | `controller:rw` |
| `setExperienceImprovement` | Join or leave the TP-Link user experience improvement program. | `controller:rw` |
| `setGeneralSettings` | Change the controller name, region, time zone and DST. | `controller:rw` |
| `setRadiusProxy` | Turn the controller RADIUS proxy on or off, with port and options. | `controller:rw` |
| `setRemoteLogging` | Send controller logs to a remote syslog server, or stop. | `controller:rw` |
| `setControllerLogging` | Set the controller log level: AUTO, or CUSTOM per module. | `controller:rw` |
| `setClientRecognition` | Turn client recognition on or off. | `controller:rw` |
| `setClientDetailInformation` | Turn client recognition, health, history and data trend recording on or off. | `controller:rw` |
| `createWebhook` | Create a controller webhook (1-3 URLs, retry policy, template, secret). | `controller:rw` |
| `updateWebhook` | Change a webhook URLs, retry policy, template or secret. | `controller:rw` |
| `deleteWebhook` | Delete a controller webhook. | `controller:rw` |
| `testWebhook` | Send a test event to webhook URLs and return the delivery status. | `controller:rw` |
| `sendTestMail` | Send a test email through an SMTP server. | `controller:rw` |
| `checkControllerUpdate` | Check TP-Link for a newer controller version; nothing is installed. | `controller:rw` |
| `setLicenseAutoActive` | Turn automatic license activation for new devices on or off. | `controller:rw` |

#### Dashboard tabs

| Tool | Description | Category |
| --- | --- | --- |
| `createDashboardTab` | Create an empty custom dashboard tab. | `dashboard:rw` |
| `renameDashboardTab` | Rename a dashboard tab. | `dashboard:rw` |
| `resetDashboardTab` | Reset a built-in tab to its defaults; custom tabs are refused. | `dashboard:rw` |
| `deleteDashboardTab` | Delete a dashboard tab; the Overall tab is refused. | `dashboard:rw` |
| `setDashboardTabCards` | Set the cards of one tab; every other tab is sent unchanged so none is deleted. | `dashboard:rw` |

#### Logs and notifications

| Tool | Description | Category |
| --- | --- | --- |
| `setGlobalLogNotifications` | Change which controller-wide logs are recorded, emailed or sent to a webhook, by key. | `logs:rw` |
| `setSiteLogNotifications` | Change which site logs are recorded, emailed or sent to a webhook, by key. | `logs:rw` |
| `setGlobalAuditNotifications` | Change which controller-wide audit categories go to a webhook. | `logs:rw` |
| `setSiteAuditNotifications` | Change which site audit categories go to a webhook. | `logs:rw` |
| `resetGlobalLogNotifications` | Reset every controller-wide log notification to the defaults. | `logs:rw` |
| `resetSiteLogNotifications` | Reset every site log notification to the defaults. | `logs:rw` |
| `resolveSiteAlerts` | Mark selected site alerts as resolved, by ID (never "all"). | `logs:rw` |
| `deleteSiteEventLogs` | Delete selected site event logs by ID (never "all"). | `logs:rw` |
| `deleteSiteAlertLogs` | Delete selected site alert logs by ID (never "all"). | `logs:rw` |
| `deleteGlobalEventLogs` | Delete selected controller-wide event logs by ID (never "all"). | `logs:rw` |
| `deleteGlobalAlertLogs` | Delete selected controller-wide alert logs by ID (never "all"). | `logs:rw` |

#### Incidents and reports

| Tool | Description | Category |
| --- | --- | --- |
| `setIncidentStatus` | Mark selected incidents unresolved, resolved or ignored, by ID (never "all"). | `insights:rw` |
| `deleteIncidents` | Delete selected incidents by ID (never "all"). | `insights:rw` |
| `setAnomalyEventSetting` | Turn detection of one anomaly on or off, with severity and thresholds. | `insights:rw` |
| `setAnomalyNotification` | Change which incidents are emailed; merged over the current setting. | `insights:rw` |
| `createReportTab` | Create a custom network report tab. | `dashboard:rw` |
| `updateReportTab` | Replace a custom network report tab; built-in tabs are refused. | `dashboard:rw` |
| `deleteReportTabs` | Delete custom network report tabs by ID; built-in tabs are refused. | `dashboard:rw` |

### Site & Client

Site listing, client monitoring, and client-level operational controls (rate limits, block/unblock, reconnect).

<details>
<summary>Read tools (40)</summary>

| Tool | Description |
|---|---|
| `listSites` | Lists all sites configured on the controller. |
| `getDisasterMode` | Gets the Japan disaster mode status of the site. |
| `getSiteSettingUsage` | Shows which features the site has configured (virtual WAN, VPNs, QoS, IPS/IDS, IP-MAC binding...), one boolean each. |
| `getSiteCapacity` | Get site capacity settings including maximum device and client counts. |
| `listSiteTags` | List the site tags with their IDs. |
| `listScenarios` | List site scenarios and whether each is built in. |
| `listPlacedSitePositions` | List sites placed on the global map with coordinates. |
| `listUnplacedSitePositions` | List sites not yet placed on the global map (paginated, name search). |
| `getSiteOverrides` | Show which settings of the given sites override their site template. |
| `getSiteHealthOverview` | Get the global-map health overview of a site (device and client health, incidents, alerts). |
| `getSiteJumbo` | Get the switch jumbo frame size of the site. |
| `getSiteLagHashAlgorithm` | Get the switch LAG hash algorithm of the site. |
| `listSiteTemplateModules` | Setting modules a new site template can include. |
| `listSiteTemplateAllModules` | Every site template module for basic and pro sites. |
| `getSiteTemplateSpecification` | Features a site template supports. |
| `getSiteTemplateCapacity` | Capacity limits of a site template. |
| `listSiteTemplateBoundSites` | Sites bound to a template with sync status and overrides (paginated). |
| `listSitesAvailableForTemplate` | Sites that can be bound to a template (paginated). |
| `getSiteDetail` | Get detailed information about a site, including name, region, timezone, and configuration. |
| `getSitesStatistic` | Get device, client, health and upgrade counts of up to 100 sites. Requires `siteIds`. |
| `getSiteDeviceAccount` | Get device account settings for a site. |
| `getSiteNtpStatus` | Get NTP server status and configuration for a site. |
| `getSiteRememberSetting` | Get the remember device setting for a site. |
| `getSiteSpecification` | Get site specification including device limits and feature capabilities. |
| `getSiteUrl` | Get the URL associated with a site for OpenAPI access. |
| `getSiteTemplateConfig` | Get configuration settings for a site template. Requires `siteTemplateId`. |
| `getSiteTemplateDetail` | Get detailed information about a site template. Requires `siteTemplateId`. |
| `getSiteTemplateList` | List the site templates with their bound-site counts (paginated). |
| `listClients` | Lists active client devices for a site. |
| `getClient` | [DEPRECATED] Use `listClients` instead. When you have a client MAC, `getClientDetail` is also available. This tool filters the site client list in-process. |
| `listMostActiveClients` | Gets the most active clients sorted by traffic usage. |
| `listClientsActivity` | Gets client activity statistics over time. |
| `listClientsPastConnections` | Gets past connection history for clients. |
| `getClientConnectionHistory` | Get the connection and roaming history of one client (epoch milliseconds). |
| `getClientTimeline` | Get timeline events of one client: connection, association, roaming or disconnection. |
| `getClientHealthDetail` | Get the health of one client for a time range (epoch milliseconds). |
| `getClientHealthTimeline` | Get the health score timeline of one client (epoch milliseconds). |
| `getClientSearchFieldOptions` | Get the values available for the client list filters. |
| `getClientCorrectionOptions` | Get the client device types a client can be corrected to. |
| `getClientLinkTopology` | Get the path from one client through APs and switches to the gateway. |
| `getClientStats` | Get traffic and signal statistics of one client at 5-minute, hourly or daily granularity (epoch seconds). |
| `getClientIncidentCounts` | Get incident counts for a set of clients. |

</details>

<details>
<summary>Write tools (5)</summary>

| Tool | Description |
|---|---|
| `setClientRateLimit` | Sets custom download/upload limits for a client, 1-1024 Kbps or Mbps, and verifies them by readback. |
| `setClientRateLimitProfile` | Applies an existing rate limit profile to a client and verifies it by readback. |
| `disableClientRateLimit` | Removes a client's custom limits or rate limit profile and verifies by readback. |
| `blockClient` | Blocks a client from network access and verifies the blocked state by readback. |
| `unblockClient` | Restores a blocked client to network access and verifies by readback. |
| `reconnectClient` | Forces a wireless client to reconnect, after confirming the client exists. |

</details>

<details>
<summary>Write tools (device-level, 2)</summary>

| Tool | Description |
|---|---|
| `rebootDevice` | Reboots one adopted device after confirming it is in the site; previews the target by default and reports the reboot as `submitted` (check `listDevices` for its return). |
| `setDeviceLed` | [DEPRECATED] Calls a route absent from the official Open API spec; use `setApConfig` (general-config) or `setGatewayConfig` for `ledSetting`. |

</details>

---

### Device

Device inventory, per-device detail (switches, gateways, APs), firmware, cable tests, and device configuration.

<details>
<summary>Read tools (159)</summary>

| Tool | Description |
|---|---|
| `listDevices` | Lists provisioned devices for a given site. |
| `listIotTransmitPower` | Lists IoT-capable devices with their broadcast transmit power (paginated). |
| `getIotAgingTime` | Get how long an IoT device stays registered without reporting data. |
| `getDeviceStatistics` | Get 5-minute, hourly or daily statistics samples of an AP, gateway, switch or OLT. Requires `deviceMac`, `deviceType`, `granularity`, `start`, `end`, `attrs`. |
| `getDeviceTimeline` | Get the online intervals of one device between `start` and `end` (epoch seconds). Requires `deviceMac`. |
| `checkDeviceMacType` | Check whether a MAC is a device in the site and its type. Requires `deviceMac`. |
| `getDeviceAdoptResult` | Get the result of the last adoption of a device. Requires `deviceMac`. |
| `getDeviceOnlineUpgradeResult` | Get the result of the last online firmware upgrade of a device. Requires `deviceMac`. |
| `getDeviceRememberConfig` | Get a device's remember setting (0 off, 1 on, 2 follow site). Requires `deviceMac`. |
| `getDeviceUplinkInfo` | Get the upstream device, port, speed and duplex of chosen devices. Requires `deviceMacs`. |
| `getDeviceIncidentCounts` | Get open incident counts of chosen devices in one site or controller-wide (`global`). Requires `deviceMacs`. |
| `checkRadsecUnsupportedDevices` | Check whether the site has devices that cannot run RadSec. |
| `listBridgeGroupDevices` | List devices already in a bridge group or still ungrouped, one page at a time. Requires `grouped`. |
| `getFirmwareCheckTask` | Get the result of a latest-firmware check: which devices have newer firmware. Requires `taskId`. |
| `getDevice` | [DEPRECATED] Use `listDevices` instead and filter results client-side. This tool filters the site device list in-process; there is no dedicated device-detail endpoint. |
| `searchDevices` | Searches for devices globally across all sites the user has access to. |
| `listDevicesStats` | Queries statistics for global adopted devices with pagination and filtering. |
| `getSwitchStackDetail` | Retrieves detailed configuration and status for a switch stack. |
| `getSwitchDetail` | Fetches detailed configuration and status for a specific switch. |
| `listSwitchPortPoeInfo` | List PoE state, power, voltage, current and PD class for every switch port in the site. |
| `listSwitchPortOverview` | List every switch port in the site with link, speed, duplex, profile and STP state. |
| `listSwitchPortCounters` | List traffic, error and drop counters for every switch port in the site. |
| `getSwitchPortView` | Get the per-switch summary of the controller ports view. |
| `getSwitchQosMode` | Get the site switch QoS mode (profile-based or QoS rules, and whether the move to rules is complete). |
| `listSwitchQosRules` | List the switch QoS rules in evaluation order, with queue, DSCP remark and bound ports. |
| `getSwitchQosDscpMapping` | Get the switch QoS queue-to-DSCP map. |
| `getSwitchQosQueueScheduling` | Get the scheduling type and weight of each switch QoS queue. |
| `listSwitchQosSelectableDevices` | List the switches (or only their MACs) a QoS rule of a given type can bind to. |
| `listSwitchQosUpgradableDevices` | List switches that can move from profile-based QoS to QoS rules. |
| `getSwitchQosDeviceInfo` | Get brief info and capabilities of chosen switches for QoS rules. Requires `switchMacs`. |
| `getArpDetectionStatus` | Get whether switch ARP detection is on for the site and whether DHCP snooping fills its binding table. |
| `listArpDetections` | List the switch ARP detection entries (ports per switch), without the full port dump. |
| `listArpDetectionSwitches` | List switches that support ARP detection, with their ports and the uplink/downlink ports the controller does not allow. |
| `getArpDetectionPortVlans` | Get the networks and VLANs on each port and LAG of a switch, for IP-MAC-port bindings. Requires `switchMac`. |
| `getDhcpSnoopingStatus` | Get whether switch DHCP snooping is on for the site. |
| `listDhcpSnooping` | List the switch DHCP snooping entries (ports per switch), without the full port dump. |
| `listDhcpSnoopingSwitches` | List switches that support DHCP snooping, with their ports and the uplink/downlink ports the controller does not allow. |
| `getDhcpSnoopingBindings` | Get the IP-MAC bindings DHCP snooping learned on chosen ports of a switch. Requires `switchMac`, `ports`. |
| `listSwitchRoutingTable` | Get the routing table of a switch. Requires `switchMac`. |
| `listSwitchOspfNeighbors` | Get the OSPF neighbor table of a switch. Requires `switchMac`. |
| `getSwitchSdmUsage` | Get the hardware table entries a switch uses per SDM category. Requires `switchMac`. |
| `getSwitchL3SdmTemplate` | Get the SDM template a switch runs. Requires `switchMac`. |
| `getSwitchRpvstInstances` | Get the Rapid PVST+ instances of a switch. Requires `switchMac`. |
| `getSwitchesRpvstInstances` | Get the Rapid PVST+ VLAN instances of several switches. Requires `switchMacs`. |
| `getSwitchStpInstanceDetail` | Get one spanning tree instance of a switch. Requires `switchMac`, `stp`. |
| `listSwitchStaticRoutes` | List the static routes of a switch. Requires `switchMac`. |
| `listSwitchVrfs` | List the VRFs of a switch. Requires `switchMac`. |
| `getSwitchNetworkVlanPorts` | Get the ports and LAGs of a switch that carry a network VLAN. Requires `switchMac`, `networkId`, `vlan`. |
| `listNetworkVlanSwitches` | List the switches that carry a network VLAN, with compact ports. Requires `networkId`, `vlan`. |
| `getSwitchesCommonNetworks` | Get the networks present on every one of several switches. Requires `switchMacs`. |
| `getSwitchesHealthTimeline` | Get the health score timeline of several switches. Requires `switchMacs`, `start`, `end`. |
| `getSwitchPortLayouts` | Get the front-panel port layout of switch models with a non-standard layout (controller-wide). |
| `listCliConfigs` | List switch CLI configurations of one type (site, device or model CLI), paginated. Requires `cliType`. |
| `listPoePorts` | Lists the PoE-capable devices of the site with their PoE port IDs. |
| `getSwitchSupport` | Shows whether the site has L2 switches and enterprise switches. |
| `getCliConfig` | Get one switch CLI configuration with its commands. Requires `cliType`, `configId`. |
| `listCliDevices` | List switches a CLI configuration can target (or, with `forImport`, import variables from). |
| `listCliModels` | List switch models a model CLI can target. |
| `getSwitchStatistics` | Get the statistics view of a switch: ports, link, PoE, traffic and uplink. Requires `switchMac`. |
| `getSwitchStatisticsChart` | Get 5-minute CPU, memory and per-port traffic samples of a switch. Requires `switchMac`, `start`, `end`, `attrs`. |
| `listSwitchLldpNeighbors` | List LLDP neighbors per port of a switch (uplinks, APs). |
| `listSwitchInterfaces` | List the VLAN interfaces of a switch. |
| `getSwitchInterfacesBrief` | Get the brief list of a switch's VLAN interfaces. |
| `listSwitchPortLagNetworks` | List the networks used on a switch's ports and LAGs. |
| `listSwitchNetworksDetail` | List each network on a switch with its native, tagged and untagged ports and LAGs. |
| `getSwitchExistingNetworks` | Get the networks that exist on a switch. |
| `listSwitchDhcpUsers` | List DHCP users seen by a switch. |
| `getSwitchDdmInfo` | Get SFP digital diagnostics (DDM) of a switch. |
| `getSwitchHealthDetail` | Get switch health (CPU, memory, ports) for a time range in epoch milliseconds. |
| `getSwitchHealthTimeline` | Get the switch health score timeline for a time range in epoch milliseconds. |
| `listSwitchPortTags` | List the switch port labels of the site. |
| `getGatewayDetail` | Fetches detailed configuration and status for a specific gateway. |
| `getGatewayWanStatus` | Gets WAN port status for a specific gateway. |
| `getGatewayLanStatus` | Gets LAN port status for a specific gateway. |
| `getGatewayPorts` | Gets port information for a specific gateway. |
| `getApDetail` | Fetches detailed configuration and status for a specific access point. |
| `getApRadios` | Gets per-band radio traffic counters (packets, bytes, drops, errors, retries) for an access point. |
| `getStackPorts` | Gets port information for a switch stack. |
| `listPendingDevices` | Lists devices pending adoption in a site. |
| `getAllDeviceBySite` | Gets all devices in a site including offline and disconnected devices. |
| `getFirmwareInfo` | Gets the latest available firmware info for a device. Use `listDevices` for MACs. |
| `getGridAutoCheckUpgrade` | Gets the auto-check firmware upgrade plan list (paginated). |
| `listSwitchNetworks` | Lists VLAN network assignments for a switch (paginated). Requires `switchMac`. |
| `getSwitchGeneralConfig` | Gets general configuration for a switch. Requires `switchMac`. |
| `getCableTestLogs` | Gets cable test history for a switch. Requires `switchMac`. |
| `getCableTestFullResults` | Gets full per-port cable diagnostics for a switch. Requires `switchMac`. |
| `getOswStackLagList` | Gets Link Aggregation Group (LAG) list for a switch stack. Requires `stackId`. |
| `getStackNetworkList` | Gets VLAN network list for a switch stack (paginated). Requires `stackId`. |
| `getApUplinkConfig` | Gets uplink configuration for an AP (wired/mesh mode). Requires `apMac`. |
| `getRadiosConfig` | Gets per-radio configuration for an AP (channel, power, width). Requires `apMac`. |
| `getApVlanConfig` | Get VLAN configuration for an access point, including management VLAN and per-SSID VLAN tagging settings. |
| `getMeshStatistics` | Gets mesh link statistics for an AP. Requires `apMac`. |
| `getRFScanResult` | Gets last RF scan results for an AP. Requires `apMac`. |
| `getSpeedTestResults` | Gets last speed test results for an AP. Requires `apMac`. |
| `getApSnmpConfig` | Gets SNMP configuration for an AP. Requires `apMac`. |
| `getApLldpConfig` | Gets LLDP configuration for an AP. Requires `apMac`. |
| `getApGeneralConfig` | Gets general configuration for an AP (name, LED, country). Requires `apMac`. |
| `getUplinkWiredDetail` | Get wired uplink detail for an access point: uplink switch, port number, link speed, and PoE status. |
| `getDownlinkWiredDevices` | Gets wired downlink devices on an AP's LAN ports. Requires `apMac`. |
| `getFirmwareUpgradePlan` | Get the firmware upgrade plan list for devices managed by the controller. |
| `getUpgradeLogs` | Get firmware upgrade logs showing the history of upgrade operations performed on devices. |
| `getDeviceTagList` | Get the list of device tags defined in a site. |
| `getApQosConfig` | Get QoS configuration for a specific access point. Requires `apMac`. |
| `getApIpv6Config` | Get IPv6 configuration for a specific access point. Requires `apMac`. |
| `getSitesApsIpSetting` | Get IP settings for an AP. Requires `apMac`. |
| `getSitesApsChannelLimit` | Get channel limit configuration for an AP. Requires `apMac`. |
| `getSitesApsAvailableChannel` | Get list of available channels for an AP. Requires `apMac`. |
| `getSitesApsLoadBalance` | Get load balance configuration for an AP. Requires `apMac`. |
| `getSitesApsOfdma` | Get OFDMA configuration for an AP. Requires `apMac`. |
| `getSitesApsPowerSaving` | Get power saving configuration for an AP. Requires `apMac`. |
| `getSitesApsTrunkSetting` | Get trunk port setting for an AP. Requires `apMac`. |
| `getSitesApsBridge` | Get bridge configuration for an AP. Requires `apMac`. |
| `listSitesApsPorts` | List ports for an AP. Requires `apMac`. |
| `getApAfcStatus` | Get the AFC (6 GHz standard power) status of an AP. Requires `apMac`. |
| `getApLanTraffic` | Get the wired LAN traffic counters of an AP. Requires `apMac`. |
| `getApInterferenceDetectionStatus` | Get the interference detection status of an AP. Requires `apMac`. |
| `listInterferenceDetectionAps` | List the APs that can run interference detection (an AP drops out while it scans). |
| `getInterferenceDetectionUnsupportedAps` | Get the MACs of APs that cannot run interference detection. |
| `getBatchInterferenceDetectionStatus` | Get the status of batch interference detection runs. Requires `historyIds`. |
| `listInterferenceDetectionHistory` | List batch interference detection runs with their APs and checks. |
| `listInterferenceDetectionHistoryAps` | List the APs of a batch run and what each can measure. Requires `historyId`. |
| `getInterferenceDetectionHistoryChannelLoad` | Get the channel utilization one AP measured in a batch run. Requires `historyId` and `apMac`. |
| `listInterferenceDetectionHistoryInterference` | List the non-Wi-Fi interference a batch run found. Requires `historyId`. |
| `listInterferenceDetectionHistoryWifiInterference` | List the neighbouring Wi-Fi networks a batch run found, for every AP or one radio of one AP. Requires `historyId`. |
| `getApChannelLoad` | Get the channel utilization from the latest interference detection on an AP. Requires `apMac`. |
| `listApInterference` | List the non-Wi-Fi interference from the latest detection on an AP. Requires `apMac`. |
| `listApWifiInterference` | List the neighbouring Wi-Fi networks from the latest detection on an AP. Requires `apMac`. |
| `getApSpectralScanResult` | Get decoded results of a running environment (spectral) scan on an AP. Requires `apMac` and `times`. |
| `getApSpectralScanHistory` | Get the decoded last environment (spectral) scan of an AP. Requires `apMac`. |
| `exportInterferenceDetectionHistory` | Export the Wi-Fi networks a batch interference detection run found, as CSV text. Requires `historyId`. |
| `exportApInterferenceDetection` | Export the Wi-Fi networks the latest interference detection on an AP found, as CSV text. Requires `apMac`. |
| `getApL3Access` | Get the L3 access setting of an AP. Requires `apMac`. |
| `getApLagConfig` | Get the uplink LAG setting of an AP, or whether it is unsupported. Requires `apMac`. |
| `getApManagementWlan` | Get the management SSID of an AP. Requires `apMac`. |
| `getApVlanSettings` | Get the management and VoIP VLAN of an AP (v2 route). Requires `apMac`. |
| `getApAntennaSetting` | Get the antenna mode and per-band gain of an AP with switchable antennas. Requires `apMac`. |
| `getApBridgeInfo` | Get the point-to-point bridge group (main AP and client APs) of a bridge AP. Requires `apMac`. |
| `getApPairingWindowResult` | Get the pairing window state and the client APs found by a bridge AP. Requires `apMac`. |
| `listApMeshCandidateParents` | List the APs a mesh AP could use as its uplink parent, with hops, RSSI and the recommended one. Requires `apMac`. |
| `getApsChannelInfo` | Get the channels, DFS flags, power and widths each radio of the listed APs may use. Requires `apMacs`. |
| `listApPortVlans` | List the VLANs on the LAN ports of an AP. Requires `apMac`. |
| `getApSsidOverrides` | Get the per-AP SSID overrides of an AP, with the ssidEntryId values for `setApSsidOverrides`. Requires `apMac`. |
| `getApRfScanResult` | Get the latest RF scan result of an AP. Requires `apMac`. |
| `listLockToApAps` | List the APs that clients can be locked to. |
| `getSitesSwitchesEs` | Get ES switch details. Requires `switchMac`. |
| `getSitesSwitchesEsGeneralConfig` | Get ES switch general configuration. Requires `switchMac`. |
| `listSitesCableTestSwitchesPorts` | List cable test port info for a switch. Requires `switchMac`. |
| `listSitesCableTestSwitchesIncrementResults` | Get incremental cable test results for a switch. Requires `switchMac`. |
| `getUpgradeOverviewCritical` | Get the number of critical models available for upgrade. |
| `getUpgradeOverviewTryBeta` | Get the current status of the try-beta firmware upgrade switch. |
| `listUpgradeFirmwares` | List available firmware packages for upgrade (paginated). |
| `listUpgradeOverviewFirmwares` | List the firmware available per model for one release channel (stable by default; paginated). |
| `listSitesStacks` | List switch stacks in a site (paginated). |
| `getSitesDeviceWhiteList` | Get the device adoption whitelist for a site (paginated). |
| `listSitesSettingIotDevices` | List devices in a site that support Bluetooth advertising (iBeacon) (paginated). |
| `getSitesGatewaysGeneralConfig` | Get general configuration for a gateway. Requires `gatewayMac`. |
| `getSitesGatewaysPin` | Get PIN information for a gateway. Requires `gatewayMac`. |
| `getSitesGatewaysSimCardUsed` | Get SIM card usage info for a gateway. Requires `gatewayMac`. |
| `getSitesHealthGatewaysWansDetails` | Get gateway WAN health details. Requires `gatewayMac`. |

</details>

<details>
<summary>Write tools (31)</summary>

| Tool | Description |
|---|---|
| `createDeviceTag` | Create a device tag, verified by readback. Requires `name`. |
| `renameDeviceTag` | Rename a device tag, verified by readback. Requires `tagId`, `name`. |
| `deleteDeviceTag` | Delete a device tag; the preview lists the devices that lose it. Requires `tagId`. |
| `setDeviceTags` | Replace the tag set of chosen devices, verified from the device list. Requires `deviceMacs`, `tagIds`. |
| `setDeviceRememberConfig` | Set a device's remember setting (0, 1 or 2), verified by readback. Requires `deviceMac`, `remember`. |
| `startFirmwareCheck` | Ask the cloud for the latest firmware of every device in the site (nothing is upgraded); returns a task ID. |
| `setApPowerSaving` | Updates AP power saving configuration with support checks and dry-run preview. Requires `apMac`. |
| `setApSsidOverrides` | Override SSIDs on one AP only (disable, rename, password, VLAN), verified against the effective SSID state. Requires `apMac`. |
| `setApVlanSettings` | Change the management and VoIP VLAN of one AP, verified by readback. Requires `apMac`. |
| `setApsVlanSettings` | Apply one management/VoIP VLAN setting to several APs; refused APs are listed and the rest verified. Requires `apMacs`. |
| `setApLagConfig` | Turn uplink LAG of one dual-uplink AP on or off or change its hash mode, verified by readback. Requires `apMac`. |
| `setApsLagConfig` | Apply one LAG setting to several APs; per-AP refusals (-39413) are listed and the rest verified. Requires `apMacs`. |
| `setApAntennaSetting` | Change the antenna mode and gain of an AP with switchable antennas, verified by readback. Requires `apMac`. |
| `setApManagementWlan` | Change the management SSID of an AP that offers one, verified by readback (PSK write-only). Requires `apMac`. |
| `setApUplinkConfig` | Choose the uplink port of an AP with several Ethernet ports, or automatic, verified by readback. Requires `apMac`. |
| `setApsPortConfig` | Configure the same LAN ports (status, VLAN, PoE out, rate limits) on several APs with downlink ports. Requires `apMacs`. |
| `startApPairingWindow` | Open the pairing window of a bridge main AP. Requires `apMac`. |
| `stopApPairingWindow` | Close the pairing window of a bridge main AP. Requires `apMac`. |
| `changeApBridgeRole` | Swap the main and client roles of a point-to-point bridge pair. Requires `mainMac` and `clientMac`. |
| `startApSpeedTest` | Start a speed test between a main AP and its mesh or bridge client. Requires `apMac` and `childMac`. |
| `updateApGpsLocation` | Replace an AP's stored location with the position its GPS reports. Requires `apMac`. |
| `moveApsToSite` | Move APs to another site, verified by listing them in the target site. Requires `apMacs` and `targetSiteId`. |
| `startApRfScan` | Start an RF scan on an AP; clients on the scanned bands lose service while it runs. Requires `apMac`. |
| `startBatchInterferenceDetection` | Start interference detection on the listed APs only; returns the run's `historyId`. Clients can see short interruptions. |
| `startApInterferenceDetection` | Start interference detection on one AP; clients can see short interruptions. Requires `apMac`. |
| `deleteInterferenceDetectionHistory` | Delete one batch interference detection run. Requires `historyId`. |
| `startApSpectralScan` | Start an environment (spectral) scan on an AP; its clients can lose service until it is stopped. Requires `apMac`. |
| `stopApSpectralScan` | Stop an environment (spectral) scan so the AP returns to normal service. Requires `apMac`. |
| `setApChannelLimit` | Updates AP channel-limit configuration with support checks and dry-run preview. Requires `apMac`. |
| `setApConfig` | Updates documented AP configuration families with dry-run preview. Covers AP general, IP, IPv6, QoS, radio, service, load-balance, OFDMA, trunk, bridge, WLAN group, port, channel, AFC, and antenna settings. Setter-only families return planned payloads and an explicit warning when controller readback is unavailable. Requires `apMac`. |
| `setGatewayConfig` | Updates documented gateway configuration families with dry-run preview. Covers general, services, advanced, radios, WLAN, and port settings. Setter-only families return planned payloads and an explicit warning when controller readback is unavailable. Requires `gatewayMac`. |

</details>

---

### Network

WAN/LAN configuration, SSIDs, WLAN groups, routing, NAT, DHCP, DNS, firewall settings, bandwidth control, and related network services.

<details>
<summary>Read tools (96)</summary>

| Tool | Description |
|---|---|
| `getInternetInfo` | Gets internet configuration information for a site. |
| `getAvailableWanPorts` | Lists the WAN ports a gateway feature can use. Requires `function`. |
| `listAvailableVirtualWans` | Lists the WAN ports a virtual WAN can be created on. |
| `getInternet` | [DEPRECATED] Use `getInternetInfo` instead. Gets full WAN/Internet configuration for the site gateway. |
| `getInternetBasicPortInfo` | Gets WAN port summary/basic info for the site gateway. |
| `getInternetLoadBalance` | Gets WAN load balancing configuration (failover/load balance). |
| `getWanPortsConfig` | Gets per-port WAN configuration including connection type and IP settings. |
| `getWanLanStatus` | Gets WAN-LAN connectivity status for a site. |
| `getGridVirtualWan` | Gets virtual WAN list (paginated). |
| `getIspBandScan` | Gets ISP band scan results for a WAN port. Requires `portUuid`. |
| `getDisableNatList` | Gets the list of wired networks with NAT disabled (paginated). |
| `getLtePortConfig` | Gets LTE/cellular WAN port configuration. |
| `getWanPortDetail` | [DEPRECATED] Use `getWanPortsConfig` instead. Gets detailed WAN port configuration for all gateway WAN ports. |
| `getWanIspProfile` | Gets ISP scan profile result for a WAN port. Requires `portUuid`. |
| `getWanQosConfig` | Gets QoS configuration for gateway WAN ports. |
| `getWanHealthDetail` | [DEPRECATED] Alias for the WAN health tool; kept for backward compatibility. Requires `gatewayMac`. |
| `getWanUsageStats` | [DEPRECATED] Use `getDashboardTrafficActivities` instead. Gets WAN traffic usage statistics for the site. |
| `getWanNatConfig` | Gets one-to-one NAT rules (paginated). |
| `getPortForwardingStatus` | Gets port forwarding status and rules. Required: `type` (`user` or `upnp`). Optional pagination: `page` (default 1), `pageSize` (default 10). |
| `getLanNetworkList` | [DEPRECATED] Use `getLanNetworkListV2` instead. This tool aggregates all pages; getLanNetworkListV2 is explicitly paginated. |
| `getLanNetworkListV2` | Get the LAN network list using the v2 API, with richer VLAN and DHCP data (paginated). |
| `getLanNetworkListV3` | List LAN networks with full settings from the v3 route (paginated). |
| `listVlanPurposeNetworks` | List VLAN-only networks (paginated). |
| `listNetworkVlanDevices` | List the devices that carry a network's VLAN. Requires `networkId`, `vlan`. |
| `listNetworkVlanPorts` | List, per switch, the ports and clients on a network's VLAN (paginated). Requires `networkId`, `vlan`. |
| `listNetworkVlanSsids` | List the SSIDs that use a network's VLAN (paginated). Requires `networkId`, `vlan`. |
| `getNetworkVlanDeviceSupportPorts` | Show which device ports can carry a network's VLAN. Requires `networkId`, `vlan`. |
| `listDhcpServerDevices` | List devices that can serve DHCP for a network, with their capabilities (paginated). |
| `listNetworkClients` | List clients that can be chosen in network settings (paginated). |
| `getNetworkProcess` | Get the delivery state of a LAN network change (`brief` for the state only). Requires `networkId`. |
| `getNetworkDhcpServerCapabilities` | Show what a network's DHCP server can report. Requires `networkId`. |
| `getNetworkDhcpServerInfo` | Get a network's DHCP pool and free address count. Requires `networkId`. |
| `listLanSwitchSettings` | List, per switch, the ports using each port profile (paginated). |
| `listIsolationInterfaces` | List LAN network interfaces with their isolation state. |
| `getInterfaceLanNetwork` | Gets interface-level LAN network bindings. Optional type filter (0=WAN, 1=LAN). |
| `getInterfaceLanNetworkV2` | Get interface-level LAN network bindings (v2 API). Returns richer per-interface VLAN and network data. |
| `getLanProfileList` | Gets the list of LAN profiles configured in a site. |
| `listSwitchProfiles` | List switch port profiles (v2) one page at a time, with their networks, PoE, 802.1X, isolation, bandwidth and spanning tree settings. |
| `listNetworkSwitches` | List the switches that carry the given LAN networks. |
| `checkVlanPortSupport` | Check, per device and port, whether ports can carry the given VLANs. Nothing is changed. |
| `listNetworkDevicePorts` | Show the port state of chosen devices for a network VLAN before creating or changing the network. |
| `checkLanNetwork` | Validate a new LAN network, or a change to one, without saving it. |
| `listNativeNetworkSwitches` | List the switches whose port profiles use the given networks as native network. |
| `getApLoadBalance` | [DEPRECATED] Use `getSitesApsLoadBalance` instead. Same endpoint, retained for backward compatibility. getSitesApsLoadBalance is the canonical tool name. |
| `getApOfdmaConfig` | [DEPRECATED] Use `getSitesApsOfdma` instead. Same endpoint, retained for backward compatibility. getSitesApsOfdma is the canonical tool name. |
| `getMulticastRateLimit` | Get multicast rate limit settings for a site. |
| `getWlanGroupList` | Gets the list of WLAN groups configured in a site. |
| `getSsidList` | Gets the list of SSIDs in a WLAN group. |
| `countWlanGroups` | Count the WLAN groups of a site and report whether the limit is reached. |
| `getSsidDetail` | Gets detailed information for a specific SSID. Required: `wlanId` and `ssidId`. |
| `listAllSsids` | Lists the AP and wireless-router SSIDs of all WLAN groups, one row per SSID. |
| `getPortal` | Gets one portal; secrets redacted. |
| `getPortalCustomization` | Gets the page customization of a portal. |
| `getPortalDomain` | Gets the portal domain setting. |
| `listRebootSchedules` | Lists device reboot schedules. |
| `getSiteTopology` | Gets the site topology (v2, or v3 with a status filter). |
| `listTopologyNodes` | Lists candidate topology root nodes. |
| `listTopologyDeviceClients` | Lists clients attached to one device. |
| `listTopologyClientsOfDevices` | Lists clients of several devices. |
| `getTopologyAvailableNetworks` | Lists networks and SSIDs the map can filter by. |
| `getTopologyAvailableVlans` | Lists VLANs the map can filter by. |
| `listTopologyAvailableSsids` | Lists SSIDs the map can filter by. |
| `getTopologyDiscoveryStatus` | Gets the topology discovery status. |
| `listTopologyIsolatedDevices` | Lists isolated and preconfigured devices. |
| `searchTopology` | Searches devices and clients in the topology. |
| `listTopologyVlanDevices` | Lists devices that carry one VLAN. |
| `listTopologySsidDevices` | Lists devices that broadcast one SSID. |
| `getMultiSiteTopology` | Gets the topology of several sites. |
| `listCaptureCapableDevices` | Lists devices that support packet capture. |
| `listCaptureInterfaces` | Lists the ports and radios a device can capture on. |
| `getCaptureStatus` | Gets the status of a packet capture. |
| `getLastCaptureDevice` | Gets the device of the last packet capture. |
| `getReportEmailSchedule` | Gets the scheduled report email setting. |
| `getRemoteLoggingTip` | Gets the effective site syslog target hint. |
| `listSnmpIncompatibleDevices` | Lists devices that do not support the SNMP version. |
| `listEapDot1xCandidates` | Lists APs that can take part in EAP 802.1X. |
| `listSwitchDot1xCandidates` | Lists switches that can take part in 802.1X. |
| `getLanNetwork` | Gets one LAN network. |
| `listAllLanNetworks` | Lists every network of a site without paging. |
| `listDhcpClients` | Lists the DHCP leases of every DHCP server of a site. |
| `listDhcpReservationTargets` | Lists networks that accept DHCP reservations and their servers. |
| `listLanMulticasts` | Lists multicast snooping configurations. |
| `listApOuiRules` | Lists AP OUI-based VLAN rules. |
| `getSiteToSiteVpn` | Gets one site-to-site VPN; keys redacted. |
| `getClientToSiteVpnServer` | Gets one client-to-site VPN server; keys redacted. |
| `getClientToSiteVpnClient` | Gets one client-to-site VPN client; secrets redacted. |
| `listSiteToSiteVpnSummaries` | Lists site-to-site VPNs. |
| `listVpnServerSummaries` | Lists client-to-site VPN servers. |
| `listVpnClientSummaries` | Lists client-to-site VPN clients. |
| `checkVpnUsage` | Checks which features use a VPN. |
| `listVpnIpPools` | Lists address pools available to VPN servers. |
| `listVpnServersForUsers` | Lists VPN servers users can be assigned to. |
| `listVpnUsersByProtocol` | Lists VPN users of one protocol. |
| `listVpnServerUserNames` | Lists user names of one VPN server. |
| `listVpnServerUsers` | Lists users of one VPN server. |
| `listVpnBriefUserGroups` | Lists VPN user groups. |
| `listSslVpnBriefUserGroups` | Lists SSL VPN user groups. |
| `listSslVpnBriefResources` | Lists SSL VPN resources. |
| `listSslVpnBriefResourceGroups` | Lists SSL VPN resource groups. |
| `listSslVpnRadiusProfiles` | Lists RADIUS profiles available to the SSL VPN server. |
| `listSslVpnLockedTunnels` | Lists locked SSL VPN tunnels. |
| `getAttackDefenseDefaults` | Gets the default flood and scan protection setting. |
| `listUrlFilterCategories` | Lists content filtering categories. |
| `getWirelessIdsConfig` | Gets the wireless IDS setting. |
| `getWirelessIpsConfig` | Gets the wireless IPS setting. |
| `getThreatMap` | Gets the controller-wide IPS threat map for a period. |
| `getThreatCategoryCounts` | Gets controller-wide IPS threat counts per category. |
| `listCountryThreats` | Lists IPS threats against one country (paginated). |
| `listBlockedCountries` | Lists blocked country codes. |
| `getSsidConfig` | Gets the complete configuration of one SSID by ID, secrets redacted. |
| `listDuplicateSsidNames` | Lists SSID names used more than once in the site. |
| `listSiteSsids` | Lists the SSIDs of a site one page at a time (v2), without going through WLAN groups. |
| `listWlanGroupsPaged` | Lists WLAN groups one page at a time with a name search, plus the site limits on SSIDs per band. |
| `getWlanGroup` | Gets one WLAN group by ID. |
| `listSsidApGroups` | Lists the AP groups an SSID is broadcast on. |
| `listApGroups` | Lists AP groups with AP count, SSIDs and remaining capacity. |
| `getApGroup` | Gets one AP group. |
| `listApGroupAps` | Lists the site APs grouped by AP group. |
| `getApGroupCount` | Gets the AP group count and whether the limit is exceeded. |
| `getFirewallSetting` | Gets the site-global firewall settings returned by the official Omada firewall endpoint. |
| `getVpnSettings` | Gets VPN settings for a site. |
| `listRemoteSites` | Lists the remote sites a site-to-site VPN of this site can reach. |
| `listSiteToSiteVpns` | Lists site-to-site VPN configurations. |
| `listPortForwardingRules` | [DEPRECATED] Use `getPortForwardingList` instead. Lists NAT port forwarding rules. |
| `listOsgAcls` | Lists gateway (OSG) ACL rules. |
| `listEapAcls` | Lists access point (EAP) ACL rules. |
| `listStaticRoutes` | [DEPRECATED] Use `getGridStaticRouting` instead. This tool aggregates all pages; getGridStaticRouting returns a single paginated page. |
| `getStaticRoutingInterfaceList` | Gets available interfaces for static routing. |
| `listPolicyRoutes` | [DEPRECATED] Use `getGridPolicyRouting` instead. This tool aggregates all pages; getGridPolicyRouting is paginated. |
| `getGridPolicyRouting` | Gets policy routing rules (paginated). |
| `getOspfProcess` | Gets OSPF process configuration for the site gateway. |
| `getOspfInterface` | Gets OSPF interface configuration for the site gateway. |
| `getVrrpConfig` | Gets VRRP configuration for OSW devices. |
| `getOspfNeighbors` | Gets OSPF neighbor devices for the site gateway. |
| `getGridOtoNats` | Gets 1:1 NAT rules (paginated). |
| `getAlg` | Gets ALG (Application Layer Gateway) configuration. |
| `getUpnpSetting` | Gets UPnP setting for the site gateway. |
| `getDdnsGrid` | Gets DDNS entries (paginated). |
| `getDhcpReservationGrid` | Gets DHCP reservations (paginated). |
| `getGridIpMacBinding` | Gets IP-MAC binding entries (paginated). |
| `exportDhcpReservations` | Exports DHCP reservations as CSV, all of them or filtered by MAC, network or search. |
| `checkIpMacBindingDhcpReservation` | Checks whether an IP-MAC binding conflicts with a DHCP reservation. Changes nothing. |
| `getIpMacBindingGeneralSetting` | Gets IP-MAC binding global toggle setting. |
| `getBandwidthControl` | Gets global bandwidth control configuration. |
| `getGridBandwidthCtrlRule` | Gets bandwidth control rules (paginated). |
| `getSessionLimit` | Gets session limit global setting. |
| `getGridSessionLimitRule` | Gets per-rule session limit rules (paginated). |
| `getSnmpSetting` | Gets SNMP configuration (version, community string). |
| `getLldpSetting` | Gets LLDP global setting. |
| `getRemoteLoggingSetting` | Gets remote logging (syslog) configuration. |
| `getDnsCacheDataList` | Gets the DNS cache data list (paginated). |
| `getIptvSetting` | Gets IPTV service configuration for the site. |
| `getNtpSetting` | Gets NTP server configuration and synchronisation status. |
| `getSyslogConfig` | Deprecated; alias of `getRemoteLoggingSetting` for controller syslog configuration. |
| `getAccessControl` | Gets controller access control configuration. |
| `getDnsCacheSetting` | Gets DNS cache setting. |
| `getDnsProxy` | Gets DNS proxy configuration. |
| `getIgmp` | Gets IGMP snooping and proxy setting. |
| `getSwitchVlanInterface` | Gets VLAN interface configuration for a specific switch. Requires `switchMac`. |
| `getLanDnsRules` | Gets LAN DNS rules for the site (paginated). |
| `getLanProfileEsUsage` | Gets EAP/switch device usage for a LAN profile. Requires `profileId`. |
| `getLanClientCount` | Gets client distribution breakdown across LAN segments. |
| `listRadiusProfiles` | Lists RADIUS authentication profiles. |
| `listGroupProfiles` | Lists group profiles (IP, MAC, or port groups). |
| `getApplicationControlStatus` | Gets application control status for a site. |
| `getSshSetting` | Gets SSH settings for a site. |
| `listTimeRangeProfiles` | Lists time range profiles. |
| `getRateLimitProfiles` | Gets the list of available rate limit profiles for bandwidth control. |
| `getRrmSetting` | Gets the automatic WLAN optimization (RRM) setting: mode and optional time range. |
| `listRrmIncompatibleAps` | Lists APs that cannot take part in automatic WLAN optimization. |
| `listRfPlanningExcludedAps` | Lists APs excluded from WLAN optimization (RF planning). |
| `getRfPlanningDeployHistory` | Tells whether WLAN optimization was ever deployed in the site (`firstDeploy`). |
| `listRfPlanningRecentHistory` | Lists the last 20 WLAN optimization runs with their quality index before and after. |
| `getRfPlanningHistoryTimeline` | Counts WLAN optimization runs per hour or per day in a window (epoch ms). |
| `listRfPlanningHistory` | Lists every WLAN optimization run with what it deployed, its result and which config is current. |
| `listRfPlanningHistoryByTime` | Lists WLAN optimization runs in a window (epoch ms). |
| `getRfPlanningHistory` | Gets one WLAN optimization run: original and recommended channel, width, power and band per AP radio. |
| `exportRfPlanningHistory` | Exports WLAN optimization runs as CSV text, one file per run (the controller sends a ZIP). |
| `getWlanOptimizationStatus` | Gets the automatic WLAN optimization (RRM) dashboard status. |
| `getWlanOptimizationDashboard` | Gets the RRM dashboard per band: co-channel interference, AP density, APs without data (window of at most 24 hours). |
| `getWlanOptimizationDashboardHistory` | Gets the RRM dashboard history timeline (window of at most 24 hours). |

</details>

<details>
<summary>Write tools (13)</summary>

| Tool | Description |
|---|---|
| `setFirewallSetting` | Changes only the listed firewall settings (timeouts, broadcast ping, redirects, SYN cookies), validated against the official schema; previews by default and verifies by readback. |
| `setAclConfigTypeSetting` | Sets the gateway ACL mode (`through profiles` or `custom`); previews by default, skips no-op writes and verifies by readback. |
| `createGatewayAcl` | Creates a gateway ACL rule with dry-run preview using the official Omada Gateway ACL schema. |
| `updateGatewayAcl` | Updates a gateway ACL rule with dry-run preview after confirming the ACL exists. |
| `createEapAcl` | Creates an EAP ACL rule with dry-run preview using the official Omada EAP ACL schema. |
| `updateEapAcl` | Updates an EAP ACL rule with dry-run preview after confirming the ACL exists. |
| `createSwitchAcl` | Creates a switch (OSW) ACL rule with dry-run preview using the official Omada SwitchACLConfig schema. |
| `updateSwitchAcl` | Updates a switch (OSW) ACL rule with dry-run preview after confirming the ACL exists. |
| `deleteAcl` | Deletes a gateway, EAP or switch ACL rule with dry-run preview after confirming the ACL exists, then verifies it is gone. |
| `createDhcpReservation` | Creates a DHCP reservation after validating the target LAN and optional IP address. |
| `updateDhcpReservation` | Updates a DHCP reservation after validating the target LAN and optional IP address. |
| `deleteDhcpReservation` | Deletes a DHCP reservation by MAC address with a dry-run preview option. |
| `setBandwidthControlRule` | Creates or updates a bandwidth control rule after validating the target rule id plus referenced LAN and WAN identifiers; previews by default and verifies by readback. |
| `deleteBandwidthControlRule` | Deletes a bandwidth control rule with dry-run preview after confirming the rule exists. |
| `setAccessControl` | Replaces portal access control settings with schema validation for pre-auth and free-auth policies; previews by default and verifies by readback. An empty list with the feature on clears its policies. |
| `setAppControlRule` | Creates or updates an application control rule after validating the payload shape, existing rule id and referenced application ids; previews by default and verifies by readback. |
| `deleteAppControlRule` | Deletes an application control rule after confirming it exists; previews by default and verifies the deletion by readback. |

</details>

---

### Firewall & ACL

802.1X authentication and RADIUS proxy settings.

<details>
<summary>Read tools (3)</summary>

| Tool | Description |
|---|---|
| `getDot1xConfig` | Get 802.1X switch port authentication setting. Alias for `getSwitchDot1xSetting`. |
| `getRadiusProxyConfig` | Get global RADIUS proxy configuration (controller-level, no siteId). |
| `getApplicationAcl` | [DEPRECATED] Get application control rules. Alias for `getAppControlRules`. |

</details>

---

### Firewall Traffic & QoS

Traffic shaping, QoS policies, application control, URL filtering, and MAC filtering.

<details>
<summary>Read tools (11)</summary>

| Tool | Description |
|---|---|
| `getGatewayQosClassRules` | Get gateway QoS class rules (paginated). |
| `getBandwidthCtrlDetail` | Get bandwidth control details for a site. |
| `getAppControlRules` | Get application control rules (paginated). |
| `getAppControlCategories` | Get application control category list. |
| `getUrlFilterRules` | Get URL filter gateway rules. Alias for `getGridGatewayRule`. |
| `getUrlFilterBlacklist` | Get URL filter MAC deny list. Alias for `getGridDenyMacFiltering`. |
| `getUrlFilterWhitelist` | Get URL filter MAC allow list. Alias for `getGridAllowMacFiltering`. |
| `getMacFilterDetail` | Get MAC filter general setting. Alias for `getMacFilteringGeneralSetting`. |
| `getQosPolicy` | Get QoS policy configuration for a site. |
| `getTrafficPriority` | Get traffic priority rules for a site. |
| `getTrafficStats` | [DEPRECATED] Use `getDashboardTrafficActivities` instead. Get WAN usage statistics. Alias for `getWanUsageStats`. |
| `getQosPolicyRule` | [DEPRECATED] Alias for `getQosPolicy`. |
| `getQosMarkingRule` | [DEPRECATED] Alias for `getQosPolicy`. |
| `getDscpConfig` | [DEPRECATED] Alias for `getQosPolicy`. |

</details>

---

### Firewall IDS / IPS

Intrusion detection and prevention system configuration.

<details>
<summary>Read tools (1)</summary>

| Tool | Description |
|---|---|
| `getGlobalSecuritySetting` | [DEPRECATED] Use `getThreatList` instead. Get global security/threat management list. Alias for `getThreatList`. |

</details>

---

### Security & Threat Management

Global threat intelligence, IPS alerts, and top-threat summaries.

<details>
<summary>Read tools (2)</summary>

| Tool | Description |
|---|---|
| `getThreatList` | Gets global threat management list. Required: `archived` (bool). Optional: `startTime`/`endTime` (seconds since epoch), `severity` (0=Critical, 1=Major, 2=Moderate/Concerning, 3=Minor, 4=Low), `page`, `pageSize`. |
| `getTopThreats` | Gets the top attacking countries and threat classifications across all sites (last 24 hours by default). |

</details>

---

### Composite Troubleshooting Tools

Single-call tools that internally aggregate multiple Omada API calls in parallel. Use these instead of chaining individual tools when you need a quick overview or are starting a troubleshooting session.

<details>
<summary>Read tools (4)</summary>

| Tool | Description |
|---|---|
| `getNetworkHealthSummary` | Composite: combines dashboard overview (device/client counts), internet/WAN status, client distribution, and recent active threats into a single response. First call for any troubleshooting session. |
| `getGatewayHealth` | Composite: auto-discovers the gateway then fetches its detail (CPU, memory, firmware), WAN port statuses, LAN interface statuses, and port list in one call. Use for internet/WAN diagnostics. |
| `diagnoseClient` | Composite: given a client MAC, IP, or hostname — fetches current connection status, detailed client info (VLAN, signal, policy), and recent connection history in one call. |
| `getSecurityOverview` | Composite: combines active threat list (up to 20, newest first) and firewall settings into one response. Use for security posture checks or investigating alerts. |

</details>

---

### Dashboard / Monitor

Site dashboard widgets: WiFi and switch summaries, PoE usage, CPU/memory top-N, traffic activities, VPN tunnel stats, and RF analytics.

<details>
<summary>Read tools (46)</summary>

| Tool | Description |
|---|---|
| `getDashboardWifiSummary` | Gets WiFi summary from the site dashboard. |
| `getDashboardSwitchSummary` | Gets switch summary from the site dashboard. |
| `getDashboardTrafficActivities` | Gets traffic activity data from the site dashboard. |
| `getDashboardPoEUsage` | Gets PoE usage data from the site dashboard. |
| `getDashboardTopCpuUsage` | Gets top CPU usage data from the site dashboard. |
| `getDashboardTopMemoryUsage` | Gets top memory usage data from the site dashboard. |
| `getDashboardMostActiveSwitches` | Gets most active switches from the site dashboard. |
| `getDashboardMostActiveEaps` | Gets most active access points from the site dashboard. |
| `getDashboardOverview` | Get the site overview: device counts, client counts, connectivity graph, and overall health status. |
| `getTrafficDistribution` | Gets traffic distribution by protocol/app type over a time range. Requires `start` and `end` timestamps (seconds). |
| `getRetryAndDroppedRate` | Gets wireless retry rate and dropped packet rate over a time range. Requires `start` and `end` timestamps (seconds). |
| `getIspLoad` | Gets per-WAN ISP link load over a time range. Requires `start` and `end` timestamps (seconds). |
| `getTopAps` | Top APs over a period by retry and dropped rate (start/end seconds). |
| `getMostActiveApps` | Applications with the most traffic over a period (needs gateway DPI). |
| `getAllNetworkActivity` | Total, upload and download traffic over a period in 5-minute buckets. |
| `getClientAssociationActivities` | Wireless client association times over a period, in buckets. |
| `getClientAssociationTimeDistribution` | Distribution of wireless association times and failures over a period. |
| `getClientAppTraffic` | Applications a client used over a period (needs DPI). |
| `getAppClientTraffic` | Clients that used an application over a period (needs DPI). |
| `getCategoryClientTraffic` | Clients that used an application category over a period. |
| `getCategoryAppTraffic` | Applications of a category over a period. |
| `listClientTraffic` | Client traffic over a period (paginated). |
| `searchClientTraffic` | Search client traffic by name, network or VLAN (v2 query). |
| `listAppCategories` | Application categories with traffic over a period (paginated). |
| `listBlockedApps` | Applications blocked by application control (paginated). |
| `listAllowedApps` | Applications allowed by application control (paginated). |
| `getLongestClientUptime` | Clients connected the longest. |
| `getCurrentClientCount` | Current wired and wireless client counts. |
| `getClientsBubble` | Wireless client bubble chart data. |
| `getClientSsidDistribution` | Wireless clients per SSID. |
| `getClientSignalDistribution` | Wireless clients per signal quality and band. |
| `getClientRssiDistribution` | Wireless clients per RSSI range and band. |
| `getClientFrequencyDistribution` | Wireless clients per frequency band. |
| `getApDensity` | Whether the site has APs and APs with clients. |
| `getGatewayIspLoad` | Current ISP load of the gateway WAN ports. |
| `getNetworkOverviewCard` | Gateway, AP and switch counts and connection state. |
| `listMostActiveEapsByTraffic` | APs with the most traffic over a period (v2). |
| `listDashboardTabs` | Dashboard tabs with their card IDs. |
| `listDashboardTabsWithoutOverall` | Dashboard tabs except Overall. |
| `listReportTabs` | Network report tabs with their card groups. |
| `getReportTab` | One network report tab. |
| `getChannels` | Gets channel distribution and utilization across all APs. |
| `getSite6gApExists` | Shows whether the site has an AP with a 6 GHz radio. |
| `getInterference` | Gets top RF interference sources detected by APs. |
| `getGridDashboardTunnelStats` | Gets VPN tunnel statistics. Required: `type` (0 = Server, 1 = Client). |
| `getGridDashboardIpsecTunnelStats` | Gets IPsec tunnel statistics. |
| `getGridDashboardOpenVpnTunnelStats` | Gets OpenVPN tunnel statistics by type. Requires `type` parameter. |

</details>

---

### Insight

Site-level insights: threat events, WIDS, rogue AP detection, VPN tunnel stats, incidents (anomaly detection) and Wi-Fi/AP health.

<details>
<summary>Read tools (24)</summary>

| Tool | Description |
|---|---|
| `listSiteThreatManagement` | Lists site IPS threat events over a period (last 24 hours by default; archived optional). |
| `getWids` | Gets WIDS (Wireless Intrusion Detection) information for a site. |
| `getRogueAps` | Gets rogue access points detected in a site. |
| `getVpnTunnelStats` | Gets VPN tunnel statistics for a site. |
| `listAnomalyIncidents` | Incidents (detected anomalies) over a period, with counts by status and level (paginated, epoch ms). |
| `getExperienceIndex` | Gets the last wireless experience index scan of the site. |
| `getAnomalyIncident` | One incident with its object, timeline and suggestions. |
| `getUnresolvedIncidentCount` | Number of active incidents. |
| `getAnomalyStatistics` | Incident counts over a period by status, category and level. |
| `getAnomalyIncidentDistribution` | Incidents per hour over a period. |
| `getAnomalyCategoryIncidents` | Incident counts per anomaly code in one category (11-19). |
| `listInfluencingDevices` | Devices affected by an incident (paginated). |
| `listInfluencingClients` | Clients affected by an incident (paginated). |
| `listDeviceIncidents` | Incidents of one device over a period (paginated). |
| `listStackIncidents` | Incidents of one switch stack over a period (paginated). |
| `getIncidentRanking` | Ranking of one anomaly code over a period. |
| `getIncidentObjectRanking` | Devices and clients most affected by one anomaly code. |
| `listAnomalySettings` | Incident detection settings per anomaly code (paginated). |
| `getAnomalyNotificationSetting` | Incident email notification setting. |
| `getWifiHealthTimeline` | Wi-Fi health score over a period (epoch ms). |
| `getWifiSubHealthTimeline` | Wi-Fi health sub-scores over a period (epoch ms). |
| `getApHealthDetail` | AP health with CPU, memory, interference and client factors (epoch ms). |
| `getApHealthTimeline` | AP health score over a period (epoch ms). |
| `listWifiHealthTopClients` | Devices and clients with the worst Wi-Fi health at a point in time. |

</details>

---

### VPN

Site-to-site and client-to-site VPN configuration, tunnel details, and user management.

<details>
<summary>Read tools (19)</summary>

| Tool | Description |
|---|---|
| `getIpsecTunnelList` | List all site-to-site VPN (IPsec) tunnels. Alias for `listSiteToSiteVpns`. |
| `getIpsecTunnelDetail` | Get detailed config for a specific IPsec tunnel by ID. Alias for `getSiteToSiteVpnInfo`. |
| `getAdvancedVpnSetting` | Get advanced VPN configuration settings for a site. Alias for `getVpnSettings`. |
| `getVpnUserList` | Get VPN users for a site (paginated). |
| `getVpnUserDetail` | Get users for a specific client-to-site VPN server. |
| `getVpnClientStatus` | Get status of client-to-site VPN clients. Alias for `listClientToSiteVpnClients`. |
| `getVpnRouteConfig` | [DEPRECATED] Use `getGridPolicyRouting` instead. This tool aggregates all pages; getGridPolicyRouting is paginated. |
| `listVpnUsers` | List every VPN user account (all protocols, v2 route). Passwords are redacted. |
| `listSslVpnResources` | List SSL VPN resources and the resource groups that use them. |
| `listSslVpnResourceGroups` | List SSL VPN resource groups, including the built-in Group_ALL and Group_LAN. |
| `listSslVpnUserGroups` | List SSL VPN user groups with their resource groups and members. |
| `listSslVpnUserGroupUsers` | List the SSL VPN users of one user group. Passwords are redacted. |
| `listSslVpnLocks` | List SSL VPN username and IP locks with remaining lock time. |
| `getEoGreTunnelConfig` | Get the site EoGRE tunnel settings. |
| `listVpnServerStatus` | List client-to-site VPN server status for one VPN type. |
| `listVpnServerClientStatus` | List the clients connected to one client-to-site VPN server. |
| `listVpnClientStatus` | List client-to-site VPN client tunnel status for one VPN type (L2TP, PPTP, OpenVPN, WireGuard). |
| `listSiteToSiteVpnStatus` | List site-to-site VPN status for IPsec or WireGuard tunnels. |
| `listSiteToSiteVpnPeerStatus` | List the peer status of one site-to-site VPN tunnel (tunnel id from listSiteToSiteVpnStatus). |

</details>

---

### Profiles

RADIUS, PPSK, service, QoS, schedule, group policy, VLAN, user role, portal, APN, Wi-Fi calling, OUI and Bonjour profiles.

<details>
<summary>Read tools (27)</summary>

| Tool | Description |
|---|---|
| `getGoogleLdapProfile` | Get Google LDAP profile configuration for a site. |
| `getBuiltinRadiusUsers` | Get built-in RADIUS server user list (paginated). |
| `getRadiusUserDetail` | [DEPRECATED] Alias for `getBuiltinRadiusUsers`. |
| `getPpskNetworkProfile` | List PPSK network profiles for a site by type. |
| `getPpskUserGroup` | Get PPSK user group details for a specific profile. |
| `getPpskUserList` | [DEPRECATED] Alias for `getPpskUserGroup`. |
| `getServiceProfile` | Get service type profiles (paginated). Alias for `listServiceType`. |
| `getQosProfile` | Get rate limit profiles. Alias for `getRateLimitProfiles`. |
| `getScheduleProfile` | Get time range profiles. Alias for `listTimeRangeProfiles`. |
| `getGroupPolicyDetail` | Get group policy profiles filtered by group type. |
| `getIpGroupProfile` | [DEPRECATED] Get IP group profiles. Alias for `getGroupPolicyDetail` with groupType="0". |
| `getUrlGroupProfile` | [DEPRECATED] Get URL/port group profiles. Alias for `getGroupPolicyDetail` with groupType="1". |
| `getAppGroupProfile` | [DEPRECATED] Get MAC group profiles. Alias for `getGroupPolicyDetail` with groupType="2". |
| `getVlanProfile` | Get LAN/VLAN profiles. Alias for `getLanProfileList`. |
| `getUserRoleProfile` | Get user role profiles from the controller (global, no siteId). |
| `getPortalProfile` | Get captive portal profiles for a site. |
| `listApnProfiles` | List APN profiles used by LTE/5G gateways. Passwords are masked. |
| `listCertProfiles` | List certificate profiles (CA and client certificates) with their file ids, MD5s and expiry. |
| `listAllCertProfiles` | List every certificate profile of a site in one unpaged call. |
| `getCertProfile` | Show the parsed certificate of one profile: issuer, subject, serial, validity, key size. |
| `listWifiCallingProfiles` | List Wi-Fi calling profiles with their carriers and ePDG servers. |
| `listOuiProfileSummaries` | List every OUI profile as id and name (`wireless-auth`). |
| `listSwitchOuiRules` | List switch OUI-based VLAN rules. Returns every page. |
| `listSwitchOuiValidVlans` | List the VLANs OUI-based VLAN rules can use. Returns every page. |
| `listSwitchOuiRuleSwitches` | List switches for OUI-based VLAN rules with auto-add-VLAN support (paginated). |
| `listSwitchOuiSupportedSwitches` | List switches, stacks and M-LAG pairs that support OUI-based VLAN rules (paginated). |
| `listSwitchOuiAutoAddVlanSwitches` | List switches that can add OUI rule VLANs to ports automatically (paginated). |
| `getSwitchOuiAutoAddVlan` | Show whether the site adds OUI rule VLANs to switch ports automatically. |
| `getSwitchOuiAutoAddVlanAllSupport` | Show whether every switch supports adding OUI rule VLANs automatically. |
| `listIotServers` | List IoT transport streams. Tokens and client IDs are masked. |
| `getSiteMailServer` | Get the site mail server. The authorization code is masked. |
| `getMldSetting` | Get the site MLD setting and gateway support. |
| `getSpeedTestSetting` | Get the scheduled gateway speed test setting. |
| `getPortalLogoutSetting` | Get the captive portal logout domain. |
| `listPortalsWithLogout` | List captive portals with logout enabled. |
| `getIotRadioSetting` | Get the AP Bluetooth (IoT) radio setting. The passcode is masked. |
| `getIntelliRecoverSetting` | Get the automatic intelli-recover setting. |
| `listIntelliRecoverDevices` | List devices Intelli Recover monitors, or with `eligible` the ones that can be monitored (paginated). |
| `listIntelliRecoverClients` | List clients Intelli Recover monitors, or with `eligible` the ones that can be monitored (paginated). |

</details>

---

### Logs

Site-level and global event, alert, and audit logs.

<details>
<summary>Read tools (8)</summary>

| Tool | Description |
|---|---|
| `listSiteEvents` | Lists site event logs. |
| `listSiteAlerts` | Lists site alert logs. |
| `listSiteAuditLogs` | Lists site audit logs. |
| `listGlobalEvents` | Lists global event logs across all sites. |
| `listGlobalAlerts` | Lists global alert logs across all sites. |
| `listApSsidOverrideAuditLogs` | Audit log of SSID override changes on one AP (paginated). |
| `listFailedUpgradeDevices` | Devices whose firmware upgrade failed in an upgrade run (paginated). |
| `getFailedUpgradeFirmware` | Firmware available for the devices whose upgrade failed. |

</details>

---

### Controller

Controller-level settings: certificates, ports, data retention, telemetry, and global dashboard.

<details>
<summary>Read tools (16)</summary>

| Tool | Description |
|---|---|
| `getCertificate` | Get SSL/TLS certificate configuration for the controller. |
| `getClientHistoryDataEnable` | Get the client history data collection enable setting. |
| `getControllerPort` | Get the controller port configuration for device adoption. |
| `getDataRetention` | Get data retention settings for the controller. |
| `getExperienceImprovement` | Get the experience improvement program setting (telemetry). |
| `getGlobalDashboardOverview` | Get global controller dashboard overview without client data. |
| `getPortalPort` | Get portal port configuration for the controller web interface. |
| `getClientRecognition` | Show whether client recognition is on. |
| `getLicenseAutoActive` | Show whether licenses are activated on new devices automatically. |
| `getAvailableLicenseCount` | Get unused licenses for one device category. Requires `category`. |
| `getClientDetailInformation` | Show the client recognition, health, history and data trend switches. |
| `getControllerDstInfo` | Get the controller daylight saving time state. |
| `getSiteDstInfo` | Get the daylight saving time state of a site. |
| `getPrivacyPolicyStatus` | Show whether the privacy policy has been accepted. |
| `getUpgradePort` | Get the HTTPS port devices use to download firmware. |
| `listGlobalGatewayWanStatus` | List gateway WAN status across all sites (paginated). |

</details>

---

### Maintenance

Controller and site backups, restores, and rogue AP exports.

<details>
<summary>Read tools (7)</summary>

| Tool | Description |
|---|---|
| `getBackupFileList` | List available controller backup files. |
| `getBackupResult` | Get the result of the most recent controller backup operation. |
| `getRestoreResult` | Get the result of the most recent controller restore operation. |
| `getSiteBackupFileList` | List available backup files for a site. |
| `getSiteBackupResult` | Get the backup result for a site. |
| `getRogueApExport` | Export Rogue AP scan results for a site in CSV or Excel format. |
| `getBackupSchedule` | Get the controller automatic backup schedule (timing, retention, storage target). |

</details>

<details>
<summary>Write tools (9)</summary>

| Tool | Description |
|---|---|
| `backupController` | [DEPRECATED] Controller backup to the self/cloud server; removed from the Open API in controller 6.3. Prefer `backupControllerToFileServer`. |
| `backupControllerToFileServer` | Trigger a controller configuration backup to an external file server (FTP/SFTP). |
| `restoreController` | [DEPRECATED] Controller restore from the self/cloud server; removed from the Open API in controller 6.3. Prefer `restoreControllerFromFileServer`. |
| `restoreControllerFromFileServer` | Restore controller configuration from a backup file on an external file server. |
| `backupSites` | Trigger a multi-site configuration backup to the self/cloud server (up to 300 sites). |
| `backupSitesToFileServer` | Trigger a multi-site configuration backup to an external file server (up to 300 sites). |
| `restoreSites` | Restore multiple site configurations from backup files on the self/cloud server. |
| `restoreSitesFromFileServer` | Restore multiple site configurations from backup files on an external file server. |
| `setBackupSchedule` | Change the controller automatic backup schedule. Preview by default; verified by readback. |

</details>

---

### Account Users

User and role management for the controller.

<details>
<summary>Read tools (6)</summary>

| Tool | Description |
|---|---|
| `getAllCloudUsers` | List all cloud users on the controller, excluding the root account. |
| `getAllLocalUsers` | List all local users on the controller, excluding the root account. |
| `getAllRoles` | [DEPRECATED] Use `getUserRoleProfile` instead. List all user roles configured on the controller. |
| `getAllUsersApp` | List all users (cloud and local); the controller allows it only for authorization-code apps. |
| `getAvailableRoles` | List roles available for user assignment. |
| `getRoleDetail` | Get detailed information about a specific role. Requires `roleId`. |

</details>

<details>
<summary>Write tools (3)</summary>

| Tool | Description |
|---|---|
| `createRole` | Create a custom administrator role with per-area privileges. Preview by default. |
| `updateRole` | Rename a custom role or change its privileges; built-in roles are refused. Preview by default. |
| `deleteRole` | Delete a custom role; built-in and bound roles are refused. Preview by default. |

</details>

With OAuth client credentials (the only mode this server uses), controller 6.3 rejects the user-management routes (`/users`, `/users/local`, `/users/cloud`, `/roles/available`) with error -44118: they require the authorization-code mode. `getAllLocalUsers`, `getAllCloudUsers` and `getAvailableRoles` therefore fail on 6.3, and user create/modify/delete are not implemented.

---

### Account SSO

SAML identity providers and external (SSO) user groups.

<details>
<summary>Read tools (3)</summary>

| Tool | Description |
|---|---|
| `listSamlIdps` | List SAML identity providers configured for controller single sign-on. |
| `listExternalUserGroups` | List SSO external user groups (role and site scope for IdP users). |
| `listExternalUsers` | List users who have signed in through SSO. |

</details>

<details>
<summary>Write tools (6)</summary>

| Tool | Description |
|---|---|
| `createSamlIdp` | Add a SAML identity provider. Preview by default. |
| `updateSamlIdp` | Replace a SAML identity provider (login URL, certificate). Preview by default. |
| `deleteSamlIdp` | Delete a SAML identity provider. Preview by default. |
| `createExternalUserGroup` | Create an SSO external user group with a role and site scope. Preview by default. |
| `updateExternalUserGroup` | Replace an SSO external user group. Preview by default. |
| `deleteExternalUserGroup` | Delete an SSO external user group. Preview by default. |

</details>

---

### Account Cloud

Cloud access, MFA, and remote binding status.

<details>
<summary>Read tools (4)</summary>

| Tool | Description |
|---|---|
| `getCloudAccessStatus` | Get cloud access status for the controller. |
| `getCloudUserInfo` | Get cloud user account information. |
| `getMfaStatus` | Get global MFA (multi-factor authentication) status. |
| `getRemoteBindingStatus` | Get remote binding status between controller and cloud. |

</details>

<details>
<summary>Write tools (1)</summary>

| Tool | Description |
|---|---|
| `setMfaStatus` | Turn controller-wide two-factor authentication on or off. Preview by default; verified by readback. |

</details>

---

### Schedules

PoE, port, reboot, and firmware upgrade schedules.

<details>
<summary>Read tools (5)</summary>

| Tool | Description |
|---|---|
| `getPoeScheduleList` | List PoE schedules for a site. |
| `getPortScheduleList` | List port schedules for a site. |
| `getPortSchedulePorts` | List ports with port schedule assignments for a site. |
| `getRebootScheduleList` | List device reboot schedules for a site template. Requires `siteTemplateId`. |
| `getUpgradeScheduleList` | List firmware upgrade schedules for a site. |

</details>

---

<details>
<summary><strong>Supported Omada API Operations</strong> — compatibility table mapping Omada API operation IDs to MCP tool names</summary>

| Operation ID                        | Description                                               | Tool                          |
| ----------------------------------- | --------------------------------------------------------- | ----------------------------- |
| `getSiteList` | List controller sites.                                    | `listSites` |
| `getDeviceList` | List devices assigned to a site.                          | `listDevices`, ~~`getDevice`~~ [DEPRECATED] |
| `searchGlobalDevice` | Search for devices across all accessible sites.           | `searchDevices` |
| `getGridAdoptedDevicesStatByGlobal` | Query statistics for global adopted devices.              | `listDevicesStats`            |
| `getOswStackDetail` | Retrieve details for a switch stack.                      | `getSwitchStackDetail` |
| `getSwitch` | Get detailed info for a specific switch.                  | `getSwitchDetail` |
| `getGateway` | Get detailed info for a specific gateway.                 | `getGatewayDetail` |
| `getGatewayWanPortStatus` | Get WAN port status for a specific gateway.               | `getGatewayWanStatus` |
| `getGatewayLanPortStatus` | Get LAN port status for a specific gateway.               | `getGatewayLanStatus` |
| `getGatewayPorts` | Get port info for a specific gateway.                     | `getGatewayPorts` |
| `getAp` | Get detailed info for a specific access point.            | `getApDetail` |
| `getApRadios` | Get radio info for a specific access point.               | `getApRadios` |
| `getStackPorts` | Get port info for a switch stack.                         | `getStackPorts` |
| `getGridPendingDevices` | List devices pending adoption in a site.                  | `listPendingDevices` |
| `getGridActiveClients` | List active clients connected to a site.                  | `listClients`, ~~`getClient`~~ [DEPRECATED] |
| `getMostActiveClients` | Get most active clients sorted by traffic.                | `listMostActiveClients` |
| `getClientActivity` | Get client activity statistics over time.                 | `listClientsActivity` |
| `getGridPastConnections` | Get client past connection history.                       | `listClientsPastConnections` |
| `updateClientRateLimitSetting` | Set rate limit setting for a client.                      | `setClientRateLimit`, `setClientRateLimitProfile`, `disableClientRateLimit` |
| `getRateLimitProfileList` | Get rate limit profile list.                              | `getRateLimitProfiles` |
| `getGlobalThreatList` | Get global view threat management list.                   | `getThreatList` |
| `getTopThreatList` | Get top threats from global threat management.            | `getTopThreats` |
| `getInternet` | [DEPRECATED] Use `getInternetInfo` instead. Get internet configuration info for a site.               | `getInternetInfo` |
| `getPortForwardStatus` | Get port forwarding status by type.                       | `getPortForwardingStatus` |
| `getLanProfileList` | Get LAN profile list.                                     | `getLanProfileList` |
| `getWlanGroupList` | Get WLAN group list.                                      | `getWlanGroupList` |
| `getSsidList` | Get SSID list for a WLAN group.                           | `getSsidList` |
| `getSsidDetail` | Get detailed SSID configuration.                          | `getSsidDetail` |
| `getSsidListAll` | List SSIDs across all WLAN groups.                        | `listAllSsids` |
| `getFirewallSetting` | Get the site-global firewall settings returned by the official Omada firewall endpoint. | `getFirewallSetting` |
| `modifyFirewallSetting` | Update site firewall settings with dry-run support. | `setFirewallSetting` |
| `getVpn` | Get VPN settings for a site.                              | `getVpnSettings` |
| `getSiteToSiteVpnList` | List site-to-site VPN configurations.                     | `listSiteToSiteVpns` |
| `getPortForwardingList` | List NAT port forwarding rules.                           | `getPortForwardingList` (prefer); ~~`listPortForwardingRules`~~ [DEPRECATED] |
| `getOsgAclList` | List gateway ACL rules.                                   | `listOsgAcls` |
| `getAclConfigTypeSetting` | Get gateway ACL config mode for the site gateway. | `getAclConfigTypeSetting` |
| `modifyAclConfigTypeSetting` | Update gateway ACL config mode with dry-run support. | `setAclConfigTypeSetting` |
| `createOsgAcl` | Create a gateway ACL with dry-run support. | `createGatewayAcl` |
| `modifyOsgAcl` | Update a gateway ACL with dry-run support. | `updateGatewayAcl` |
| `getEapAclList` | List access point ACL rules.                              | `listEapAcls` |
| `createEapAcl` | Create an EAP ACL with dry-run support. | `createEapAcl` |
| `modifyEapAcl` | Update an EAP ACL with dry-run support. | `updateEapAcl` |
| `getOswAclList` | List switch ACL rules. | `getOswAclList` |
| `createOswAcl` | Create a switch ACL with dry-run support. | `createSwitchAcl` |
| `modifyOswAcl` | Update a switch ACL with dry-run support. | `updateSwitchAcl` |
| `deleteAcl` | Delete a gateway, EAP or switch ACL rule with dry-run support. | `deleteAcl` |
| `getStaticRoutingList` | List static routing rules.                                | `getGridStaticRouting` (prefer); ~~`listStaticRoutes`~~ [DEPRECATED] |
| `getRadiusProfileList` | List RADIUS authentication profiles.                      | `listRadiusProfiles` |
| `getGroupProfileList` | List group profiles (IP, MAC, port groups).               | `listGroupProfiles` |
| `getApplicationControlStatus` | Get application control status for a site.                | `getApplicationControlStatus` |
| `addRule` | Create an application control rule with dry-run support. | `setAppControlRule` |
| `editRule` | Update an application control rule with dry-run support. | `setAppControlRule` |
| `deleteRules` | Delete an application control rule with dry-run support. | `deleteAppControlRule` |
| `getSshSetting` | Get SSH settings for a site.                              | `getSshSetting` |
| `getTimeRangeProfileList` | List time range profiles.                                 | `listTimeRangeProfiles` |
| `getWanLanStatus` | Get WAN-LAN connectivity status for a site.               | `getWanLanStatus` |
| `getSiteThreatManagementList` | List site-level threat management events.                 | `listSiteThreatManagement` |
| `getWids` | Get WIDS information for a site.                          | `getWids` |
| `getRogueAps` | Get rogue access points detected in a site.               | `getRogueAps` |
| `getVpnTunnelStats` | Get VPN tunnel statistics for a site.                     | `getVpnTunnelStats` |
| `getSiteEvents` | List site event logs.                                     | `listSiteEvents` |
| `getSiteAlerts` | List site alert logs.                                     | `listSiteAlerts` |
| `getSiteAuditLogs` | List site audit logs.                                     | `listSiteAuditLogs` |
| `getEvents` | List global event logs across all sites.                  | `listGlobalEvents` |
| `getAlerts` | List global alert logs across all sites.                  | `listGlobalAlerts` |
| `disableClientRateLimit` | Disable rate limiting for a specific client, removing any bandwidth.... | `disableClientRateLimit` |
| `getAccessControl` | Get controller access control configuration. | `getAccessControl` |
| `modifyAccessControl` | Update portal access control configuration with dry-run support. | `setAccessControl` |
| `getAlg` | Get ALG (Application Layer Gateway) configuration for the site gateway. | `getAlg` |
| `getAllDeviceBySite` | Get all devices in a site including offline and disconnected devices. | `getAllDeviceBySite` |
| `getApDetail` | Fetch full configuration and status for a specific access point: mo.... | `getApDetail` |
| `getApGeneralConfig` | Get general configuration for an access point. | `getApGeneralConfig` |
| `getApLldpConfig` | Get LLDP (Link Layer Discovery Protocol) configuration for an acces.... | `getApLldpConfig` |
| `getApRadios` | Get radio status for a specific access point: 2.4GHz and 5GHz band .... | `getApRadios` |
| `getApSnmpConfig` | Get SNMP configuration for an access point. | `getApSnmpConfig` |
| `getApUplinkConfig` | Get the uplink configuration for an access point. | `getApUplinkConfig` |
| `getBandwidthControl` | Get the global bandwidth control configuration for the site. | `getBandwidthControl` |
| `getCableTestLogs` | Get cable test logs for a switch. | `getCableTestLogs` |
| `getChannels` | Get channel distribution and utilization across all APs. | `getChannels` |
| `getClient` | [DEPRECATED] Use `listClients` instead. When you have a client MAC, `getClientDetail` is also available. This tool filters the site client list in-process. | `getClient` |
| `getDashboardPoEUsage` | Get PoE (Power over Ethernet) usage statistics for a site, showing .... | `getDashboardPoEUsage` |
| `getDashboardSwitchSummary` | Get switch summary for a site dashboard: total switch count, total .... | `getDashboardSwitchSummary` |
| `getDashboardTopCpuUsage` | Get the top devices by CPU usage for a site, useful for identifying.... | `getDashboardTopCpuUsage` |
| `getDashboardWifiSummary` | Get WiFi summary for a site dashboard: total APs, connected AP coun.... | `getDashboardWifiSummary` |
| `getDdnsGrid` | Get DDNS (Dynamic DNS) entries for the site gateway. | `getDdnsGrid` |
| `getDevice` | [DEPRECATED] Use `listDevices` instead. This alias filters the device list in-process to return a single device; there is no separate device-detail API. | `getDevice` |
| `getDhcpReservationGrid` | Get DHCP reservations for the site. | `getDhcpReservationGrid` |
| `createDhcpReservation` | Create a DHCP reservation for the site after LAN/IP validation and duplicate-IP preflight. | `createDhcpReservation` |
| `updateSitesSettingServiceDhcp` | Update an existing DHCP reservation for the site. | `updateDhcpReservation` |
| `deleteSitesSettingServiceDhcp` | Delete an existing DHCP reservation for the site. | `deleteDhcpReservation` |
| `getDnsCacheSetting` | Get DNS cache setting for the site gateway. | `getDnsCacheSetting` |
| `getDnsProxy` | Get DNS proxy configuration for the site gateway. | `getDnsProxy` |
| `getFirewallSetting` | Get the site-global firewall settings returned by the official Omada firewall endpoint. | `getFirewallSetting` |
| `modifyFirewallSetting` | Update site firewall settings with dry-run support. | `setFirewallSetting` |
| `getFirmwareInfo` | Get the latest available firmware information for a device. | `getFirmwareInfo` |
| `getGatewayDetail` | Fetch full configuration and status for a specific gateway: model, .... | `getGatewayDetail` |
| `getGatewayLanStatus` | Get LAN port status for a specific gateway: port link state, speed,.... | `getGatewayLanStatus` |
| `getGatewayPorts` | Get all WAN and LAN port details for a specific gateway: link statu.... | `getGatewayPorts` |
| `getGatewayWanStatus` | Get the WAN port status and connectivity information for a specific.... | `getGatewayWanStatus` |
| `getGridBandwidthCtrlRule` | Get bandwidth control rules for the site gateway. | `getGridBandwidthCtrlRule` |
| `createBandwidthCtrlRule` | Create a bandwidth control rule with dry-run support. | `setBandwidthControlRule` |
| `modifyBandwidthCtrlRule` | Update a bandwidth control rule with dry-run support. | `setBandwidthControlRule` |
| `deleteBandwidthCtrlRule` | Delete a bandwidth control rule with dry-run support. | `deleteBandwidthControlRule` |
| `getGridIpMacBinding` | Get IP-MAC binding entries for the site. | `getGridIpMacBinding` |
| `getGridOtoNats` | Get 1:1 NAT rules for the site gateway. | `getGridOtoNats` |
| `getGridPolicyRouting` | Get policy routing rules for the site gateway. | `getGridPolicyRouting` |
| `getGridSessionLimitRule` | Get per-rule session limit rules for the site gateway. | `getGridSessionLimitRule` |
| `getGridVirtualWan` | Get virtual WAN list for the site gateway. | `getGridVirtualWan` |
| `getIgmp` | Get IGMP (Internet Group Management Protocol) setting for the site. | `getIgmp` |
| `getInterfaceLanNetwork` | Get interface-level LAN network bindings. | `getInterfaceLanNetwork` |
| `getInterference` | Get top RF interference sources detected by APs. | `getInterference` |
| `getInternet` | [DEPRECATED] Use `getInternetInfo` instead. Get full WAN/Internet configuration for the site gateway. | `getInternet` |
| `getInternetBasicPortInfo` | Get WAN port summary / basic info for the site gateway. | `getInternetBasicPortInfo` |
| `getInternetInfo` | Get internet configuration information for a site, including WAN se.... | `getInternetInfo` |
| `getInternetLoadBalance` | Get WAN load balancing configuration for the site gateway. | `getInternetLoadBalance` |
| `getIspBandScan` | Get ISP band scan results for a WAN port. Requires `portUuid`. | `getIspBandScan` |
| `getIspLoad` | Get per-WAN ISP link load over a time range. | `getIspLoad` |
| `getLanClientCount` | Get client distribution breakdown across LAN segments (wired, wireless, guest). | `getLanClientCount` |
| `getLanDnsRules` | Get LAN DNS rules configured for the site (paginated). | `getLanDnsRules` |
| `getLanNetworkList` | [DEPRECATED] Use `getLanNetworkListV2` instead. This tool aggregates all pages; getLanNetworkListV2 is explicitly paginated. | `getLanNetworkList` |
| `getLanProfileEsUsage` | Get EAP/switch device usage for a specific LAN profile. Requires `profileId`. | `getLanProfileEsUsage` |
| `getLanProfileList` | Get the list of LAN profiles configured in a site. | `getLanProfileList` |
| `getLtePortConfig` | Get LTE/cellular WAN port configuration for the site gateway. | `getLtePortConfig` |
| `getLldpSetting` | Get LLDP (Link Layer Discovery Protocol) global setting for the site. | `getLldpSetting` |
| `getMeshStatistics` | Get mesh link statistics for an access point. | `getMeshStatistics` |
| `getOswStackLagList` | Get Link Aggregation Group (LAG) list for a switch stack. | `getOswStackLagList` |
| `getPortForwardingList` | Get a paginated page of NAT port forwarding rules for the site gateway. | `getPortForwardingListPage` |
| `getPortForwardingStatus` | Get port forwarding status and rules for a site. | `getPortForwardingStatus` |
| `getRFScanResult` | [DEPRECATED] Get the last RF scan results for an access point. | `getRFScanResult` |
| `getRadiosConfig` | Get per-radio configuration for an access point. | `getRadiosConfig` |
| `getRateLimitProfiles` | Get the list of available rate limit profiles for a site. | `getRateLimitProfiles` |
| `getRemoteLoggingSetting` | Get remote logging (syslog) configuration for the site. | `getRemoteLoggingSetting` |
| `getDnsCacheDataList` | Get the DNS cache data list for the site (paginated). | `getDnsCacheDataList` |
| `getDisableNatList` | Get the list of wired networks with NAT disabled (paginated). | `getDisableNatList` |
| `getIptvSetting` | Get IPTV service configuration for the site. | `getIptvSetting` |
| `getNtpSetting` | Get NTP server configuration and synchronisation status for the site. | `getNtpSetting` |
| `getOspfInterface` | Get OSPF interface configuration for the site gateway. | `getOspfInterface` |
| `getOspfNeighbors` | Get OSPF neighbor devices for the site gateway. | `getOspfNeighbors` |
| `getOspfProcess` | Get OSPF process configuration for the site gateway. | `getOspfProcess` |
| `getSwitchVlanInterface` | Get VLAN interface configuration for a specific switch. Requires `switchMac`. | `getSwitchVlanInterface` |
| `getSyslogConfig` | [DEPRECATED] Alias of `getRemoteLogging` for controller syslog configuration. | `getSyslogConfig` |
| `getVrrpConfig` | Get VRRP configuration for OSW devices on the site. | `getVrrpConfig` |
| `getWanHealthDetail` | [DEPRECATED] Alias for the WAN health tool; kept for backward compatibility. Requires `gatewayMac`. | `getWanHealthDetail` |
| `getWanIspProfile` | Get ISP scan profile result for a WAN port. Requires `portUuid`. | `getWanIspProfile` |
| `getWanNatConfig` | Get one-to-one NAT configuration (WAN NAT rules) for the site gateway (paginated). | `getWanNatConfig` |
| `getWanPortDetail` | [DEPRECATED] Use `getWanPortsConfig` instead. Get detailed WAN port configuration for all gateway WAN ports on the site. | `getWanPortDetail` |
| `getWanQosConfig` | Get QoS configuration for gateway WAN ports on the site. | `getWanQosConfig` |
| `getWanUsageStats` | [DEPRECATED] Use `getDashboardTrafficActivities` instead. Get WAN traffic usage statistics and activity data for the site. | `getWanUsageStats` |
| `getRetryAndDroppedRate` | Get wireless retry rate and dropped packet rate over a time range. | `getRetryAndDroppedRate` |
| `getRogueAps` | Get the list of rogue (unauthorized) access points detected by WIDS.... | `getRogueAps` |
| `getSessionLimit` | Get the session limit global setting for the site gateway. | `getSessionLimit` |
| `getSnmpSetting` | Get SNMP configuration for the site. | `getSnmpSetting` |
| `getSpeedTestResults` | Get the last speed test results for an access point. | `getSpeedTestResults` |
| `getSitesApsChannelLimit` | Get AP channel-limit configuration. | `getSitesApsChannelLimit` |
| `updateSitesApsChannelLimit` | Update AP channel-limit configuration with dry-run support. | `setApChannelLimit` |
| `modifyGeneralConfig_2` | Update AP general configuration with dry-run support. | `setApConfig` |
| `modifyIpSettingConfig` | Update AP IP settings with dry-run support. | `setApConfig` |
| `modifyIpv6SettingConfig` | Update AP IPv6 settings with dry-run support. | `setApConfig` |
| `modifyApQosConfig` | Update AP QoS settings with dry-run support. | `setApConfig` |
| `modifyRadiosConfig` | Update AP radio settings with dry-run support. | `setApConfig` |
| `modifyApServicesConfig` | Update AP service settings with dry-run support. | `setApConfig` |
| `modifyApLoadBalanceConfig` | Update AP load-balance settings with dry-run support. | `setApConfig` |
| `modifyApOfdmaConfig` | Update AP OFDMA settings with dry-run support. | `setApConfig` |
| `getSitesApsPowerSaving` | Get AP power saving configuration. | `getSitesApsPowerSaving` |
| `updateSitesApsPowerSaving` | Update AP power saving configuration with dry-run support. | `setApPowerSaving` |
| `modifyApTrunkSettingConfig` | Update AP trunk settings with dry-run support. | `setApConfig` |
| `modifyApBridgeInfo` | Update AP bridge settings with dry-run support. | `setApConfig` |
| `modifyApPort` | Update AP port settings with dry-run support. | `setApConfig` |
| `modifyApChannelConfig` | Update AP channel configuration with dry-run support. | `setApConfig` |
| `modifyAfcConfig` | Update AP AFC configuration with dry-run support. | `setApConfig` |
| `modifyAntennaGainConfig` | Update AP antenna gain settings with dry-run support. | `setApConfig` |
| `updateWlanGroupConfig` | Update AP WLAN group assignment with dry-run support. | `setApConfig` |
| `modifyGeneralConfig_1` | Update gateway general configuration with dry-run support. | `setGatewayConfig` |
| `modifyConfigGeneral` | Update gateway config/general settings with dry-run support. | `setGatewayConfig` |
| `modifyConfigServices` | Update gateway services configuration with dry-run support. | `setGatewayConfig` |
| `modifyConfigAdvanced` | Update gateway advanced settings with dry-run support. | `setGatewayConfig` |
| `modifyConfigRadios` | Update gateway radio configuration with dry-run support. | `setGatewayConfig` |
| `modifyConfigWlans` | Update gateway WLAN configuration with dry-run support. | `setGatewayConfig` |
| `modifyPortConfig` | Update a gateway port configuration with dry-run support. | `setGatewayConfig` |
| `batchModifyPortConfig` | Update multiple gateway ports with dry-run support. | `setGatewayConfig` |
| `getSshSetting` | Get SSH access settings for a site. | `getSshSetting` |
| `getSsidDetail` | Get detailed information for a specific SSID (wireless network), in.... | `getSsidDetail` |
| `getSsidList` | Get the list of SSIDs (wireless networks) configured in a WLAN group. | `getSsidList` |
| `getStackNetworkList` | Get the VLAN network list for a switch stack. | `getStackNetworkList` |
| `getStackPorts` | Get all port information for a switch stack. | `getStackPorts` |
| `getSwitchDetail` | Fetch full configuration and status for a specific switch: model, f.... | `getSwitchDetail` |
| `getSwitchStackDetail` | Fetch detailed information for a specific switch stack. | `getSwitchStackDetail` |
| `getThreatList` | Get the global view threat management list. | `getThreatList` |
| `getTopThreats` | Get the top threats from the global threat management view across a.... | `getTopThreats` |
| `getTrafficDistribution` | Get traffic distribution by protocol and application type over a ti.... | `getTrafficDistribution` |
| `getUpnpSetting` | Get UPnP (Universal Plug and Play) setting for the site. | `getUpnpSetting` |
| `getVpnSettings` | Get VPN configuration settings for a site. | `getVpnSettings` |
| `getVpnTunnelStats` | Get VPN tunnel statistics for a site (paginated), including active .... | `getVpnTunnelStats` |
| `getWanLanStatus` | Get the WAN and LAN connectivity status for a site. | `getWanLanStatus` |
| `getWanPortsConfig` | Get WAN port settings for the site gateway. | `getWanPortsConfig` |
| `getWids` | Get Wireless Intrusion Detection System (WIDS) information for a si.... | `getWids` |
| `getWlanGroupList` | Get the list of WLAN groups configured in a site. | `getWlanGroupList` |
| `listAllSsids` | List all wireless SSIDs across all WLAN groups in a site: SSID name.... | `listAllSsids` |
| `listClients` | List all network clients (wired and wireless) connected to a site. | `listClients` |
| `listClientsActivity` | Get client activity statistics over time from the dashboard. | `listClientsActivity` |
| `listClientsPastConnections` | Get client past connection list with historical connection data. | `listClientsPastConnections` |
| `listDevices` | List all provisioned (adopted) network devices in a site: gateways,.... | `listDevices` |
| `listEapAcls` | List EAP (access point) ACL rules for a site: wireless client acces.... | `listEapAcls` |
| `listGlobalAlerts` | List alert logs across all sites on the controller: threshold breac.... | `listGlobalAlerts` |
| `listGlobalEvents` | List system event logs across all sites on the controller. | `listGlobalEvents` |
| `listGroupProfiles` | List group profiles (IP groups, MAC groups, port groups) configured.... | `listGroupProfiles` |
| `listMostActiveClients` | Get the most active clients in a site, sorted by total traffic. | `listMostActiveClients` |
| `listOsgAcls` | List gateway (OSG) ACL rules for a site: firewall rules controlling.... | `listOsgAcls` |
| `listPendingDevices` | List devices discovered on the network but not yet adopted into thi.... | `listPendingDevices` |
| `listPolicyRoutes` | [DEPRECATED] Use `getGridPolicyRouting` instead. This tool aggregates all pages; getGridPolicyRouting is paginated. | `listPolicyRoutes` |
| `listPortForwardingRules` | [DEPRECATED] Use `getPortForwardingList` instead. List all NAT port forwarding rules for a site: external port, inter.... | `listPortForwardingRules` |
| `listRadiusProfiles` | List RADIUS authentication profiles configured for a site: server I.... | `listRadiusProfiles` |
| `listSiteAlerts` | List alert logs for a site: threshold breaches, device failures, se.... | `listSiteAlerts` |
| `listSiteAuditLogs` | List admin audit logs for a site: who made what configuration chang.... | `listSiteAuditLogs` |
| `listSiteEvents` | List system event logs for a site: device online/offline, client co.... | `listSiteEvents` |
| `listSiteThreatManagement` | List site-level threat management events detected by IPS, with opti.... | `listSiteThreatManagement` |
| `listSiteToSiteVpns` | List site-to-site VPN configurations: tunnel name, remote IP, statu.... | `listSiteToSiteVpns` |
| `listSites` | List all sites configured on the Omada controller. | `listSites` |
| `listStaticRoutes` | [DEPRECATED] Use `getGridStaticRouting` instead. This tool aggregates all pages; getGridStaticRouting returns a single paginated page. | `listStaticRoutes` |
| `listSwitchNetworks` | List VLAN network assignments for a switch. | `listSwitchNetworks` |
| `listTimeRangeProfiles` | List time range profiles configured for a site. | `listTimeRangeProfiles` |
| `searchDevices` | Search for devices globally across all sites the user has access to. | `searchDevices` |
| `setClientRateLimit` | Set custom rate limit (bandwidth control) for a specific client. | `setClientRateLimit` |
| `getAclConfigTypeSetting` | Get the ACL configuration type setting for the site gateway (L2 or .... | `getAclConfigTypeSetting` |
| `getAttackDefenseSetting` | Get the DDoS and attack defense configuration, including flood prot.... | `getAttackDefenseSetting` |
| `getAuditLogSettingForGlobal` | Get global audit log notification settings for the controller. | `getAuditLogSettingForGlobal` |
| `getAuditLogSettingForSite` | Get site-level audit log notification settings, including audit eve.... | `getAuditLogSettingForSite` |
| `getAuditLogsForGlobal` | Get global audit logs (paginated). | `getAuditLogsForGlobal` |
| `getBandSteeringSetting` | Get the band steering configuration. | `getBandSteeringSetting` |
| `getBandwidthCtrl` | [DEPRECATED] Use `getBandwidthControl` instead. Get the global bandwidth control configuration for the site. | `getBandwidthControl` |
| `getBeaconControlSetting` | Get the beacon control setting, which manages 802.11 beacon transmi.... | `getBeaconControlSetting` |
| `getChannelLimitSetting` | [DEPRECATED] Get the channel limit setting that restricts which cha.... | `getChannelLimitSetting` |
| `getClientActiveTimeout` | Get the client inactivity timeout setting. | `getClientActiveTimeout` |
| `getClientDetail` | Get full detail for a specific client by MAC address, including con.... | `getClientDetail` |
| `getClientToSiteVpnServerInfo` | Get detailed configuration for a specific client-to-site VPN server.... | `getClientToSiteVpnServerInfo` |
| `getClientsDistribution` | Get client count distribution by connection type and band (wired, 2.... | `getClientsDistribution` |
| `getControllerStatus` | Get the Omada controller health and status, including running state.... | `getControllerStatus` |
| `getDeviceAccessManagement` | Get the device access management settings, controlling which device.... | `getDeviceAccessManagement` |
| `getEapDot1xSetting` | Get the 802.1X EAP setting for access points, controlling port-base.... | `—` |
| `getGeneralSettings` | Get the global general settings for the Omada controller, including.... | `getGeneralSettings` |
| `getGridAllowList` | Get the IPS allow list (paginated). | `getGridAllowList` |
| `getGridAllowMacFiltering` | Get the MAC address allow-list entries (paginated). | `getGridAllowMacFiltering` |
| `getGridBlockList` | Get the IPS block list (paginated). | `getGridBlockList` |
| `getGridClientHistory` | Get per-client connection history (paginated). | `getGridClientHistory` |
| `getGridDenyMacFiltering` | Get the MAC address deny-list entries (paginated). | `getGridDenyMacFiltering` |
| `getGridEapRule` | Get the URL filter AP rules (paginated). | `getGridEapRule` |
| `getGridGatewayRule` | Get the URL filter gateway rules (paginated). | `getGridGatewayRule` |
| `getGridIpsecFailover` | Get IPsec failover configuration (paginated). | `getGridIpsecFailover` |
| `getGridKnownClients` | Get historical known clients list (paginated). | `getGridKnownClients` |
| `getGridSignature` | Get the IPS signature list (paginated). | `getGridSignature` |
| `getGridStaticRouting` | Get static routing rules for the site gateway with explicit pagination. | `getGridStaticRouting` |
| `getGroupProfilesByType` | Get group profiles filtered by type (e.g. | `getGroupProfilesByType` |
| `getIpsConfig` | Get the IPS (Intrusion Prevention System) global configuration, inc.... | `getIpsConfig` |
| `getIpsecVpnStats` | Get IPsec VPN tunnel statistics for a site (paginated), including a.... | `getIpsecVpnStats` |
| `getLdapProfileList` | List all LDAP authentication profiles configured on the site. | `getLdapProfileList` |
| `getLogSettingForGlobal` | Get global log notification settings (v1), including global alert r.... | `getLogSettingForGlobal` |
| `getLogSettingForGlobalV2` | Get global log notification settings (v2), with extended notificati.... | `—` |
| `getLogSettingForSite` | Get site-level log notification settings (v1), including alert reci.... | `getLogSettingForSite` |
| `getLogSettingForSiteV2` | Get site-level log notification settings (v2), with extended notifi.... | `—` |
| `getLogging` | Get the controller logging configuration, including log levels and .... | `getLogging` |
| `getMacAuthSetting` | Get the MAC authentication global setting. | `getMacAuthSetting` |
| `getMacAuthSsids` | Get per-SSID MAC authentication settings showing which SSIDs have M.... | `getMacAuthSsids` |
| `getMacFilteringGeneralSetting` | Get the MAC filtering global setting. | `getMacFilteringGeneralSetting` |
| `getMailServerStatus` | Get the mail server connection status for the controller. | `getMailServerStatus` |
| `getMeshSetting` | Get the mesh networking configuration including mesh topology mode .... | `getMeshSetting` |
| `getOsgCustomAclList` | Get the custom gateway ACL rules list (paginated). | `getOsgCustomAclList` |
| `getOswAclList` | Get the switch ACL list (paginated). | `getOswAclList` |
| `getOuiProfileList` | Get the OUI-based device profile list (paginated). | `getOuiProfileList` |
| `getPPSKProfiles` | List Private PSK (PPSK) profiles for the site by type. | `getPPSKProfiles` |
| `getPastClientNum` | Get historical client count trend over a time range. | `getPastClientNum` |
| `getRadioFrequencyPlanningConfig` | Get the RF planning configuration for the site, including frequency.... | `getRadioFrequencyPlanningConfig` |
| `getRadioFrequencyPlanningResult` | Get the RF planning result for the site. | `getRadioFrequencyPlanningResult` |
| `getRadiusServer` | Get the global RADIUS server configuration for the controller. | `getRadiusServer` |
| `getRadiusUserList` | List local RADIUS server users (paginated). | `getRadiusUserList` |
| `getRemoteLogging` | Get the global syslog/remote logging configuration, including syslo.... | `getRemoteLogging` |
| `getRetention` | Get the data retention configuration for the controller, including .... | `getRetention` |
| `getRoamingSetting` | Get the client roaming configuration, including 802.11r/k/v setting.... | `getRoamingSetting` |
| `getRoutingTable` | Get the live routing table of the gateway or the routing switches. | `getRoutingTable` |
| `getServiceTypeSummary` | Get a summary of service type profiles for the site, including pred.... | `getServiceTypeSummary` |
| `getSiteToSiteVpnInfo` | Get detailed information about a specific site-to-site VPN by ID, i.... | `getSiteToSiteVpnInfo` |
| `getSsidsBySite` | Get a flat SSID list filtered by device type. | `getSsidsBySite` |
| `getSslVpnServerSetting` | Get the SSL VPN server configuration, including port, protocol, and.... | `getSslVpnServerSetting` |
| `getSwitchDot1xSetting` | Get the 802.1X switch port authentication setting. | `—` |
| `getThreatCount` | Get the global threat count grouped by severity level (critical, hi.... | `getThreatSeverity` |
| `getThreatDetail` | Get detailed information about a specific IPS threat event by its ID. | `getThreatDetail` |
| `getUiInterface` | Get the UI interface settings for the controller, including timeout.... | `getUiInterface` |
| `getUrlFilterGeneral` | Get the URL filter global setting, including whether URL filtering .... | `getUrlFilterGeneral` |
| `getWebhookForGlobal` | Get the global webhook notification settings, including webhook URL.... | `getWebhookForGlobal` |
| `getWebhookLogsForGlobal` | Get webhook dispatch logs (paginated). | `getWebhookLogsForGlobal` |
| `getWidsBlacklist` | Get the WIPS (Wireless Intrusion Prevention System) rogue AP blackl.... | `getWidsBlacklist` |
| `getWireguardSummary` | Get a summary of WireGuard VPN configurations for the site, includi.... | `getWireguardSummary` |
| `listClientToSiteVpnClients` | List all client-to-site VPN client configurations on the site. | `listClientToSiteVpnClients` |
| `listClientToSiteVpnServers` | List all client-to-site VPN server configurations on the site, incl.... | `listClientToSiteVpnServers` |
| `listDevicesStats` | Query statistics for global adopted devices with pagination and fil.... | `listDevicesStats` |
| `listMdnsProfile` | List all Bonjour/mDNS service profiles configured on the site for c.... | `listMdnsProfile` |
| `listServiceType` | List service type profiles (paginated). | `listServiceType` |
| `listWireguard` | List WireGuard VPN tunnels (paginated). | `listWireguard` |
| `listWireguardPeers` | List WireGuard peers (paginated). | `listWireguardPeers` |
| `getDashboardMostActiveEaps` | Get the most active access points from the site dashboard by traffic. | `getDashboardMostActiveEaps` |
| `getDashboardTopMemoryUsage` | Get top memory usage data for devices from the site dashboard. | `getDashboardTopMemoryUsage` |
| `getDashboardTrafficActivities` | Get traffic activity data and throughput summary from the site dashboard. | `getDashboardTrafficActivities` |
| `getGridDashboardTunnelStats` | Get VPN tunnel statistics for the grid dashboard view. | `getGridDashboardTunnelStats` |
| `setClientRateLimitProfile` | Apply a predefined rate limit profile to a specific client. | `setClientRateLimitProfile` |
| `getGatewayQosClassRules` | Get gateway QoS class rules (paginated). | `getGatewayQosClassRules` |
| `getBandwidthCtrlDetail` | Get bandwidth control details for a site. | `getBandwidthCtrlDetail` |
| `getAppControlRules` | Get application control rules (paginated). | `getAppControlRules` |
| `getAppControlCategories` | Get application control category list. | `getAppControlCategories` |
| `getQosPolicy` | Get QoS policy configuration for a site. | `getQosPolicy` |
| `getTrafficPriority` | Get traffic priority rules for a site. | `getTrafficPriority` |
| `getVpnUserList` | Get VPN users for a site (paginated). | `getVpnUserList` |
| `getVpnUserDetail` | Get users for a specific client-to-site VPN server by ID. | `getVpnUserDetail` |
| `getGoogleLdapProfile` | Get Google LDAP profile configuration for a site. | `getGoogleLdapProfile` |
| `getPpskUserGroup` | Get PPSK user group details for a specific profile ID. | `getPpskUserGroup` |
| `getPortalProfile` | Get captive portal profiles for a site. | `getPortalProfile` |
| `getUserRoleProfile` | Get user role profiles from the controller (global). | `getUserRoleProfile` |
| `getRadiusProxyConfig` | Get global RADIUS proxy configuration (controller-level). | `getRadiusProxyConfig` |
| `getSiteEntity` | Get site detail. | `getSiteDetail` |
| `getSiteUrlByOpenApi` | Get site URL. | `getSiteUrl` |
| `getNtpServerStatus` | Get NTP server status for a site. | `getSiteNtpStatus` |
| `getSiteSpecification` | Get site specification. | `getSiteSpecification` |
| `getSiteRememberSettingByOpenApi` | Get site remember device setting. | `getSiteRememberSetting` |
| `getSiteDeviceAccountSetting` | Get site device account setting. | `getSiteDeviceAccount` |
| `getSiteSettingCap` | Get site capacity setting. | `getSiteCapacity` |
| `getSiteTemplateList` | List site templates. | `getSiteTemplateList` |
| `getSiteTemplateEntity` | Get site template detail. | `getSiteTemplateDetail` |
| `getSiteTemplateConfiguration` | Get site template configuration. | `getSiteTemplateConfig` |
| `getDataRetention` | Get data retention settings. | `getDataRetention` |
| `getControllerPort` | Get controller port setting. | `getControllerPort` |
| `getPortalPort` | Get portal port setting. | `getPortalPort` |
| `getCertificate` | Get certificate configuration. | `getCertificate` |
| `getExpImprove` | Get experience improvement setting. | `getExperienceImprovement` |
| `getGernalSettings_1` | Get global dashboard overview without client data. | `getGlobalDashboardOverview` |
| `getClientHistoryDataEnable` | Get client history data enable setting. | `getClientHistoryDataEnable` |
| `getSelfServerFileList` | List controller backup files. | `getBackupFileList` |
| `getBackupResult` | Get controller backup result. | `getBackupResult` |
| `getRestoreResult` | Get controller restore result. | `getRestoreResult` |
| `getSiteBackupResult` | Get site backup result. | `getSiteBackupResult` |
| `getSelfServerSiteFileList` | List site backup files. | `getSiteBackupFileList` |
| `getAllCloudUsersExcludeRoot` | List all cloud users excluding root. | `getAllCloudUsers` |
| `getAllLocalUsersExcludeRoot` | List all local users excluding root. | `getAllLocalUsers` |
| `getAllRoles` | [DEPRECATED] Use `getUserRoleProfile` instead. List all roles. | `getAllRoles` |
| `getRole` | Get role detail. | `getRoleDetail` |
| `getAvailableRole` | List available roles. | `getAvailableRoles` |
| `getAppGridUsers` | List all users in app grid view. | `getAllUsersApp` |
| `getCloudAccessStatus` | Get cloud access status. | `getCloudAccessStatus` |
| `getCloudUserInfo` | Get cloud user info. | `getCloudUserInfo` |
| `getGlobalMFAStatus` | Get global MFA status. | `getMfaStatus` |
| `getRemoteBindingStatus` | Get remote binding status. | `getRemoteBindingStatus` |
| `getUpgradeScheduleList` | List upgrade schedules for a site. | `getUpgradeScheduleList` |
| `getRebootScheduleList_1` | List reboot schedules for a site template. | `getRebootScheduleList` |
| `getPoeScheduleList` | List PoE schedules for a site. | `getPoeScheduleList` |
| `getPortScheduleList` | List port schedules for a site. | `getPortScheduleList` |
| `getPortSchedulePorts` | List ports with port schedules. | `getPortSchedulePorts` |
| `getMulticastRateLimitByOpenApi` | Get multicast rate limit setting. | `getMulticastRateLimit` |
| `getApLoadBalanceConfig` | Get AP load balance configuration. | `getApLoadBalance` |
| `getApOfdmaConfig` | [DEPRECATED] Use `getSitesApsOfdma` instead. Same endpoint, retained for backward compatibility. getSitesApsOfdma is the canonical tool name. | `getApOfdmaConfig` |

</details>

## Devcontainer support

The repository includes a ready-to-use [devcontainer](https://containers.dev/) configuration with a dedicated Omada controller sidecar for local development and testing. See [`.devcontainer/README.md`](.devcontainer/README.md) for details.

## License

This project is licensed under the [MIT License](LICENSE).
