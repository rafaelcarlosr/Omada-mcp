import { describe, expect, it, vi } from 'vitest';

import { rebootPayload, rebootScheduleSpec, rebootWarnings } from '../../src/tools/rebootScheduleShared.js';

const base = {
    name: 'n',
    status: false,
    time: { timingType: 1 as const, hour: 4, minute: 0 },
    deviceMacs: ['bb:bb:bb:bb:bb:bb', 'AA-AA-AA-AA-AA-AA', 'aa:aa:aa:aa:aa:aa'],
};

describe('tools/rebootScheduleShared', () => {
    it('reads an empty answer as an empty list and sorts device MACs', async () => {
        const client = {
            listRebootSchedules: vi
                .fn()
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce([{ id: 'r1', deviceMacs: ['B', 'A'] }]),
        };
        const spec = rebootScheduleSpec(client as never, 's1', undefined);
        await expect(spec.list()).resolves.toEqual([]);
        const [record] = (await spec.list()) as Record<string, unknown>[];
        expect(spec.normalize?.(record as Record<string, unknown>)).toEqual({ id: 'r1', deviceMacs: ['A', 'B'] });
        expect(spec.normalize?.({ id: 'r2' })).toEqual({ id: 'r2' });
        expect(client.listRebootSchedules).toHaveBeenCalledWith('s1', undefined);
    });

    it('dashes, de-duplicates and sorts MACs and warns only when enabled', () => {
        expect(rebootPayload(base).deviceMacs).toEqual(['AA-AA-AA-AA-AA-AA', 'BB-BB-BB-BB-BB-BB']);
        expect(rebootWarnings(base)).toEqual([]);
        expect(rebootWarnings({ ...base, status: true })[0]).toContain('reboot');
    });
});
