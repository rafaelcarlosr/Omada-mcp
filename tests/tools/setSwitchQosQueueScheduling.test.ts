import { describe, expect, it, vi } from 'vitest';

import { registerSetSwitchQosQueueSchedulingTool } from '../../src/tools/setSwitchQosQueueScheduling.js';
import { toolHarness } from '../helpers/toolHarness.js';

const base = {
    id: 'q',
    name: 'default',
    types: 2,
    buildIn: true,
    mapping: Array.from({ length: 8 }, (_, queue) => ({ queue, type: 2, weight: queue + 1 })),
};

describe('tools/setSwitchQosQueueScheduling', () => {
    it('previews, then applies once and verifies by queue', async () => {
        let state: unknown = base;
        const fake = {
            getSwitchQosQueueScheduling: vi.fn(async () => state),
            setSwitchQosQueueScheduling: vi.fn((body: typeof base) => {
                state = { ...body, mapping: [...body.mapping].reverse() };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetSwitchQosQueueSchedulingTool, fake);
        const payload = { ...base, mapping: [...base.mapping].reverse().map((entry) => (entry.queue === 0 ? { ...entry, weight: 2 } : entry)) };
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ payload, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect((fake.setSwitchQosQueueScheduling.mock.calls[0]?.[0] as typeof base).mapping[0]).toEqual({ queue: 0, type: 2, weight: 2 });
        fake.getSwitchQosQueueScheduling.mockResolvedValueOnce('odd');
        await expect(harness.invoke({ payload })).rejects.toThrow();
        fake.getSwitchQosQueueScheduling.mockResolvedValueOnce({ mapping: 'odd' });
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned' });
        expect(harness.schema().safeParse({ payload: { ...base, mapping: base.mapping.slice(1) } }).success).toBe(false);
    });
});
