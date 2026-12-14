import { describe, expect, it, vi } from 'vitest';

import { registerSetRrmSettingTool } from '../../src/tools/setRrmSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setRrmSetting', () => {
    function fakeClient(initial: unknown) {
        let state = initial;
        return {
            getRrmSetting: vi.fn(async () => state),
            setRrmSetting: vi.fn((body: unknown) => {
                state = { ...(body as object), resource: 0 };
                return Promise.resolve(undefined);
            }),
        };
    }

    it('warns about adaptive mode, then sends the merged setting and verifies it', async () => {
        const fake = fakeClient({ mode: 0, resource: 0, timeRangeEnable: false });
        const harness = toolHarness(registerSetRrmSettingTool, fake);
        const preview = await harness.invoke({ payload: { mode: 1 } });
        expect(preview).toMatchObject({ status: 'planned', result: { warnings: [expect.stringContaining('Adaptive mode')] } });
        await expect(harness.invoke({ payload: { mode: 1 }, siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setRrmSetting).toHaveBeenCalledWith({ mode: 1, timeRangeEnable: false }, 's1', undefined);
        await expect(harness.invoke({ payload: { mode: 0 } })).resolves.not.toHaveProperty('result.warnings');
    });

    it('refuses an empty change, a time range without a profile and read-only fields', async () => {
        const fake = fakeClient('odd');
        const harness = toolHarness(registerSetRrmSettingTool, fake);
        await expect(harness.invoke({ payload: {} })).rejects.toThrow('at least one');
        await expect(harness.invoke({ payload: { mode: 1, timeRangeEnable: true } })).rejects.toThrow('needs timeRangeId');
        expect(harness.schema().safeParse({ payload: { resource: 1 } }).success).toBe(false);
        expect(fake.setRrmSetting).not.toHaveBeenCalled();
    });
});
