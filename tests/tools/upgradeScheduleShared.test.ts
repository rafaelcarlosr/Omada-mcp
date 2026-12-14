import { describe, expect, it, vi } from 'vitest';

import { schedulePayload, scheduleWarnings, upgradeScheduleSpec } from '../../src/tools/upgradeScheduleShared.js';

const base = {
    name: 'n',
    status: false,
    type: 0 as const,
    nextExecuteTime: 2_000_000_000_000,
    deviceMacs: ['bb:bb:bb:bb:bb:bb', 'AA-AA-AA-AA-AA-AA', 'aa:aa:aa:aa:aa:aa'],
};

describe('tools/upgradeScheduleShared', () => {
    it('reads an omitted result as an empty list and sorts device MACs', async () => {
        const client = {
            getUpgradeScheduleList: vi
                .fn()
                .mockResolvedValueOnce(undefined)
                .mockResolvedValueOnce({})
                .mockResolvedValueOnce([{ id: 'u1', deviceMacs: ['B', 'A'] }]),
        };
        const spec = upgradeScheduleSpec(client as never, undefined, undefined);
        await expect(spec.list()).resolves.toEqual([]);
        await expect(spec.list()).resolves.toEqual([]);
        const [record] = (await spec.list()) as Record<string, unknown>[];
        expect(spec.normalize?.(record as Record<string, unknown>)).toEqual({ id: 'u1', deviceMacs: ['A', 'B'] });
        expect(spec.normalize?.({ id: 'u2' })).toEqual({ id: 'u2' });
    });

    it('dashes, de-duplicates and sorts MACs and refuses a past run', () => {
        expect(schedulePayload(base, 1).deviceMacs).toEqual(['AA-AA-AA-AA-AA-AA', 'BB-BB-BB-BB-BB-BB']);
        expect(() => schedulePayload(base, 3_000_000_000_000)).toThrow('in the past');
    });

    it('warns only for an enabled schedule', () => {
        expect(scheduleWarnings(base)).toEqual([]);
        expect(scheduleWarnings({ ...base, status: true })[0]).toContain('reboot');
    });
});
