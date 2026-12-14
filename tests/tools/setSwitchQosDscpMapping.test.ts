import { describe, expect, it, vi } from 'vitest';

import { registerSetSwitchQosDscpMappingTool } from '../../src/tools/setSwitchQosDscpMapping.js';
import { toolHarness } from '../helpers/toolHarness.js';

const mapping = Object.fromEntries(Array.from({ length: 8 }, (_, queue) => [String(queue), Array.from({ length: 8 }, (_, i) => queue * 8 + i)]));

describe('tools/setSwitchQosDscpMapping', () => {
    it('previews, then applies once and verifies ignoring list order', async () => {
        let state: unknown = { mapping };
        const fake = {
            getSwitchQosDscpMapping: vi.fn(async () => state),
            setSwitchQosDscpMapping: vi.fn((body: { mapping: Record<string, number[]> }) => {
                state = { mapping: Object.fromEntries(Object.entries(body.mapping).map(([q, list]) => [q, [...list].reverse()])) };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetSwitchQosDscpMappingTool, fake);
        const changed = { ...mapping, '0': [1, 2, 3, 4, 5, 6, 7], '1': [8, 9, 10, 11, 12, 13, 14, 15, 0] };
        await expect(harness.invoke({ payload: { mapping: changed } })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ payload: { mapping: changed }, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setSwitchQosDscpMapping).toHaveBeenCalledWith(
            { mapping: { ...changed, '1': [0, 8, 9, 10, 11, 12, 13, 14, 15] } },
            undefined,
            undefined
        );
        fake.getSwitchQosDscpMapping.mockResolvedValueOnce('odd');
        await expect(harness.invoke({ payload: { mapping } })).rejects.toThrow();
        fake.getSwitchQosDscpMapping.mockResolvedValueOnce({});
        await expect(harness.invoke({ payload: { mapping } })).resolves.toMatchObject({ status: 'planned' });
        fake.getSwitchQosDscpMapping.mockResolvedValueOnce({ mapping: { '0': 'odd' } });
        await expect(harness.invoke({ payload: { mapping } })).resolves.toMatchObject({ status: 'planned' });
    });
});
