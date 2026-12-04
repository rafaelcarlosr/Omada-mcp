import { describe, expect, it } from 'vitest';

import { dashMac, isRecord, mergeSettingSections } from '../../src/tools/settingSections.js';

describe('tools/settingSections', () => {
    it('merges each requested section over its current allowed fields', () => {
        const current = { roaming: { fastRoamingEnable: true, aiRoamingEnable: false, extra: 1 }, other: { keep: true } };
        expect(
            mergeSettingSections(
                current,
                { roaming: { aiRoamingEnable: true }, mesh: { meshEnable: false }, skipped: undefined },
                {
                    roaming: ['fastRoamingEnable', 'aiRoamingEnable'],
                }
            )
        ).toEqual({ roaming: { fastRoamingEnable: true, aiRoamingEnable: true }, mesh: { meshEnable: false } });
        expect(mergeSettingSections('odd', { roaming: { aiRoamingEnable: true } }, {})).toEqual({ roaming: { aiRoamingEnable: true } });
    });

    it('formats MACs and recognises records', () => {
        expect(dashMac('aabbccddee01')).toBe('AA-BB-CC-DD-EE-01');
        expect(dashMac('aa:bb:cc:dd:ee:01')).toBe('AA-BB-CC-DD-EE-01');
        expect(isRecord({})).toBe(true);
        expect(isRecord([])).toBe(false);
        expect(isRecord(null)).toBe(false);
    });
});
