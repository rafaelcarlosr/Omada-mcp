import { describe, expect, it, vi } from 'vitest';

import { registerGetDeviceStatisticsTool } from '../../src/tools/getDeviceStatistics.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getDeviceStatistics', () => {
    it.each([
        ['5min', 'getDeviceStats5Min'],
        ['hourly', 'getDeviceStatsHourly'],
        ['daily', 'getDeviceStatsDaily'],
    ] as const)('reads the %s route', async (granularity, method) => {
        const fake = {
            getDeviceStats5Min: vi.fn().mockResolvedValue([{ time: 1 }]),
            getDeviceStatsHourly: vi.fn().mockResolvedValue([{ time: 1 }]),
            getDeviceStatsDaily: vi.fn().mockResolvedValue([{ time: 1 }]),
        };
        const harness = toolHarness(registerGetDeviceStatisticsTool, fake);
        const args = { deviceMac: 'aa:bb:cc:dd:ee:01', deviceType: 'switch', granularity, start: 1, end: 2, attrs: ['cpu'] };
        await expect(harness.invoke(granularity === 'daily' ? { ...args, ports: [2] } : args)).resolves.toEqual([{ time: 1 }]);
        const query = granularity === 'daily' ? { start: 1, end: 2, attrs: ['cpu'], ports: [2] } : { start: 1, end: 2, attrs: ['cpu'] };
        expect(fake[method]).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'switch', query, undefined, undefined);
    });
});
