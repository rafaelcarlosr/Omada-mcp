import { describe, expect, it, vi } from 'vitest';

import { registerGetSwitchStatisticsChartTool } from '../../src/tools/getSwitchStatisticsChart.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getSwitchStatisticsChart', () => {
    it('reads the chart with and without ports', async () => {
        const fake = { getSwitchStatisticsChart: vi.fn().mockResolvedValue({ statList: [] }) };
        const harness = toolHarness(registerGetSwitchStatisticsChartTool, fake);
        await expect(harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', start: 1, end: 2, attrs: ['tx'], ports: [2] })).resolves.toEqual({
            statList: [],
        });
        await harness.invoke({ switchMac: 'AA-BB-CC-DD-EE-01', start: 1, end: 2, attrs: ['tx'] });
        expect(fake.getSwitchStatisticsChart).toHaveBeenNthCalledWith(
            1,
            'AA-BB-CC-DD-EE-01',
            { start: 1, end: 2, attrs: ['tx'], ports: [2] },
            undefined,
            undefined
        );
        expect(fake.getSwitchStatisticsChart).toHaveBeenNthCalledWith(
            2,
            'AA-BB-CC-DD-EE-01',
            { start: 1, end: 2, attrs: ['tx'] },
            undefined,
            undefined
        );
    });
});
