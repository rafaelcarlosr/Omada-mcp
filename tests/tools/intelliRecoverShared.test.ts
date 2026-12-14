import { describe, expect, it, vi } from 'vitest';

import { addMonitored, listMonitored, MONITOR_WARNING, removeMonitored } from '../../src/tools/intelliRecoverShared.js';

const AP = '9C-A2-F4-8F-76-06';
const CL = 'AA-BB-CC-DD-EE-01';

function fakeClient(options: { eligible?: Record<string, unknown>[]; verify?: Record<string, unknown>; ignoreAdd?: boolean } = {}) {
    let devices: Record<string, unknown>[] = [];
    let clients: Record<string, unknown>[] = [];
    const eligible = options.eligible ?? [{ mac: AP, deviceType: 3, eligibleFlag: true, uplinkDevice: { port: '1' } }];
    const page = (rows: Record<string, unknown>[]) => Promise.resolve({ totalRows: rows.length, data: rows });
    return {
        listMonitoredDevices: vi.fn(() => page(devices)),
        listEligibleMonitorDevices: vi.fn(() => page(eligible)),
        listMonitoredClients: vi.fn(() => page(clients)),
        listEligibleMonitorClients: vi.fn(() => page(eligible)),
        verifyMonitorDevice: vi.fn(() => Promise.resolve(options.verify ?? { eligibleFlag: true })),
        verifyMonitorClient: vi.fn(() => Promise.resolve(options.verify ?? { eligibleFlag: true })),
        addMonitorDevices: vi.fn((rows: { mac: string }[]) => {
            if (!options.ignoreAdd) devices = [...devices, ...rows];
            return Promise.resolve(undefined);
        }),
        addMonitorClients: vi.fn((macs: string[]) => {
            clients = [...clients, ...macs.map((mac) => ({ mac }))];
            return Promise.resolve(undefined);
        }),
        deleteMonitorDevices: vi.fn((macs: string[]) => {
            devices = devices.filter((row) => !macs.includes(String(row.mac)));
            return Promise.resolve(undefined);
        }),
        deleteMonitorClients: vi.fn((macs: string[]) => {
            clients = clients.filter((row) => !macs.includes(String(row.mac)));
            return Promise.resolve(undefined);
        }),
    };
}

describe('tools/intelliRecoverShared', () => {
    it('previews, adds an eligible device with its type, verifies, then removes it', async () => {
        const client = fakeClient();
        const preview = await addMonitored(client, 'device', ['9c:a2:f4:8f:76:06'], true, {});
        expect(preview).toMatchObject({ dryRun: true, before: { [AP]: false }, planned: { [AP]: true }, warnings: [MONITOR_WARNING] });
        expect(client.addMonitorDevices).not.toHaveBeenCalled();
        await expect(addMonitored(client, 'device', [AP], false, { siteId: 's1' })).resolves.toMatchObject({ verification: { status: 'verified' } });
        expect(client.verifyMonitorDevice).toHaveBeenCalledWith({ mac: AP, deviceType: 3 }, 's1', undefined);
        expect(client.addMonitorDevices).toHaveBeenCalledWith([{ mac: AP, deviceType: 3 }], 's1', undefined);
        await expect(removeMonitored(client, 'device', [AP], true, {})).resolves.toMatchObject({ dryRun: true, planned: { [AP]: false } });
        await expect(removeMonitored(client, 'device', [AP], false, {})).resolves.toMatchObject({ verification: { status: 'verified' } });
        expect(client.deleteMonitorDevices).toHaveBeenCalledWith([AP], undefined, undefined);
    });

    it('adds and removes clients through the client routes', async () => {
        const client = fakeClient({ eligible: [{ mac: CL, eligibleFlag: true }] });
        await expect(addMonitored(client, 'client', [CL], false, {})).resolves.toMatchObject({ verification: { status: 'verified' } });
        expect(client.verifyMonitorClient).toHaveBeenCalledWith(CL, undefined, undefined);
        await expect(listMonitored(client, 'client', {})).resolves.toEqual([{ mac: CL }]);
        await expect(removeMonitored(client, 'client', [CL], false, {})).resolves.toMatchObject({ verification: { status: 'verified' } });
    });

    it('refuses ineligible, controller-refused and unlisted targets before sending', async () => {
        await expect(addMonitored(fakeClient(), 'device', [CL], false, {})).rejects.toThrow('Not eligible');
        await expect(addMonitored(fakeClient({ eligible: [{ mac: AP, eligibleFlag: false }] }), 'device', [AP], false, {})).rejects.toThrow(
            'Not eligible'
        );
        const refused = fakeClient({ verify: { eligibleFlag: false, reason: 'no PoE uplink' } });
        await expect(addMonitored(refused, 'device', [AP], false, {})).rejects.toThrow('no PoE uplink');
        expect(refused.addMonitorDevices).not.toHaveBeenCalled();
        await expect(removeMonitored(fakeClient(), 'device', [AP], false, {})).rejects.toThrow('Not monitored');
    });

    it('reports an ignored add as a mismatch and reads every page', async () => {
        const client = fakeClient({ ignoreAdd: true });
        await expect(addMonitored(client, 'device', [AP], false, {})).resolves.toMatchObject({ verification: { status: 'mismatch' } });
        const full = Array.from({ length: 1000 }, (_v, i) => ({
            mac: `AA-BB-CC-DD-${String(Math.floor(i / 256)).padStart(2, '0')}-${(i % 256).toString(16).padStart(2, '0')}`,
        }));
        const paged = {
            ...fakeClient(),
            listMonitoredDevices: vi
                .fn()
                .mockResolvedValueOnce({ totalRows: 1001, data: full })
                .mockResolvedValueOnce({ totalRows: 1001, data: [{ mac: AP }] }),
        };
        await expect(listMonitored(paged, 'device', {})).resolves.toHaveLength(1001);
        const odd = { ...fakeClient(), listMonitoredDevices: vi.fn().mockResolvedValue(null) };
        await expect(listMonitored(odd, 'device', {})).resolves.toEqual([]);
    });
});
