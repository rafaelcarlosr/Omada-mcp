import { describe, expect, it, vi } from 'vitest';

import { registerStartFirmwareCheckTool } from '../../src/tools/startFirmwareCheck.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/startFirmwareCheck', () => {
    it('previews the device count, then starts the check once', async () => {
        const fake = {
            listDevices: vi.fn(async () => [{ mac: 'a' }, { mac: 'b' }]),
            startFirmwareCheck: vi.fn().mockResolvedValue({ taskId: 'task-1' }),
        };
        const harness = toolHarness(registerStartFirmwareCheckTool, fake);
        await expect(harness.invoke({})).resolves.toMatchObject({ status: 'planned', result: { target: { deviceCount: 2 } } });
        expect(fake.startFirmwareCheck).not.toHaveBeenCalled();
        const applied = await harness.invoke({ dryRun: false });
        expect(JSON.stringify(applied)).toContain('task-1');
        expect(fake.startFirmwareCheck).toHaveBeenCalledTimes(1);
    });
});
