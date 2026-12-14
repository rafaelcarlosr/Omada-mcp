import { describe, expect, it, vi } from 'vitest';

import { registerSetSwitchQosModeTool } from '../../src/tools/setSwitchQosMode.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setSwitchQosMode', () => {
    it('previews, then applies once and verifies', async () => {
        let state = { qosMode: 0, completed: 0 };
        const fake = {
            getSwitchQosMode: vi.fn(async () => state),
            setSwitchQosMode: vi.fn((body: typeof state) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetSwitchQosModeTool, fake);
        await expect(harness.invoke({ payload: { qosMode: 1, completed: 1 } })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ payload: { qosMode: 1, completed: 1 }, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(harness.schema().safeParse({ payload: { qosMode: 2 } }).success).toBe(false);
    });
});
