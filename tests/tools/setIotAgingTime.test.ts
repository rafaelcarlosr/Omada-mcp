import { describe, expect, it, vi } from 'vitest';

import { registerSetIotAgingTimeTool } from '../../src/tools/setIotAgingTime.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setIotAgingTime', () => {
    it('previews and applies with readback', async () => {
        let state: unknown = { agingTime: 30, format: 0 };
        const fake = {
            getIotAgingTime: vi.fn(() => state),
            setIotAgingTime: vi.fn((body: unknown) => {
                state = body;
            }),
        };
        const harness = toolHarness(registerSetIotAgingTimeTool, fake);
        await expect(harness.invoke({ setting: { agingTime: 2, format: 1 } })).resolves.toMatchObject({
            status: 'planned',
            result: { before: { agingTime: 30, format: 0 } },
        });
        await expect(harness.invoke({ setting: { agingTime: 2, format: 1 }, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        state = null;
        await expect(harness.invoke({ setting: { agingTime: 2, format: 1 } })).resolves.toMatchObject({ result: { before: {} } });
        expect(() => harness.schema().parse({ setting: { agingTime: 10, format: 0 } })).toThrow('30-86400');
    });
});
