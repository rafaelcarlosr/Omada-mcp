import { describe, expect, it, vi } from 'vitest';

import { registerStartApSpeedTestTool } from '../../src/tools/startApSpeedTest.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/startApSpeedTest', () => {
    it('previews the last results, then sends once', async () => {
        const fake = { getSpeedTestResults: vi.fn().mockResolvedValue({ last: 1 }), startApSpeedTest: vi.fn().mockResolvedValue(undefined) };
        const harness = toolHarness(registerStartApSpeedTestTool, fake);
        const args = { apMac: 'AA-BB-CC-DD-EE-01', childMac: 'aa:bb:cc:dd:ee:02' };
        await expect(harness.invoke(args)).resolves.toMatchObject({ status: 'planned', result: { target: { lastResults: { last: 1 } } } });
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.startApSpeedTest).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02', undefined, undefined);
    });
});
