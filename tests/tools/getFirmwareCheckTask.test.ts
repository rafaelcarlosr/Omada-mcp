import { describe, expect, it, vi } from 'vitest';

import { registerGetFirmwareCheckTaskTool } from '../../src/tools/getFirmwareCheckTask.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getFirmwareCheckTask', () => {
    it('calls getFirmwareCheckTask', async () => {
        const fake = { getFirmwareCheckTask: vi.fn().mockResolvedValue({ ok: true }) };
        await expect(toolHarness(registerGetFirmwareCheckTaskTool, fake).invoke({ taskId: 't1' })).resolves.toEqual({ ok: true });
        expect(fake.getFirmwareCheckTask).toHaveBeenCalledWith('t1', undefined, undefined);
    });
});
