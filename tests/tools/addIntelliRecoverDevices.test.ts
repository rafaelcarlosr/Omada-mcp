import { describe, expect, it, vi } from 'vitest';

import { registerAddIntelliRecoverDevicesTool } from '../../src/tools/addIntelliRecoverDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/addIntelliRecoverDevices', () => {
    it('runs through the shared device monitor logic', async () => {
        const MAC = 'AA-BB-CC-DD-EE-01';
        const page = (rows: unknown[]) => vi.fn().mockResolvedValue({ totalRows: rows.length, data: rows });
        const monitored: unknown[] = [];
        const fake = {
            listMonitoredDevices: page(monitored),
            listMonitoredClients: page(monitored),
            listEligibleMonitorDevices: page([{ mac: MAC, deviceType: 3, eligibleFlag: true }]),
            listEligibleMonitorClients: page([{ mac: MAC, eligibleFlag: true }]),
            verifyMonitorDevice: vi.fn().mockResolvedValue({ eligibleFlag: true }),
            verifyMonitorClient: vi.fn().mockResolvedValue({ eligibleFlag: true }),
            addMonitorDevices: vi.fn(),
            addMonitorClients: vi.fn(),
            deleteMonitorDevices: vi.fn(),
            deleteMonitorClients: vi.fn(),
        };
        await expect(toolHarness(registerAddIntelliRecoverDevicesTool, fake).invoke({ macs: [MAC] })).resolves.toMatchObject({ status: 'planned' });
    });
});
