import { describe, expect, it } from 'vitest';

import { apVlanChangeSchema } from '../../src/tools/apVlanShared.js';

describe('tools/apVlanShared', () => {
    it('accepts a complete change and refuses the cross-field gaps the spec describes', () => {
        expect(apVlanChangeSchema.safeParse({ mvlanSetting: { mode: 0 } }).success).toBe(true);
        expect(
            apVlanChangeSchema.safeParse({
                voipVlanSetting: { mode: 1, lanNetworkId: 'v', ipType: 0, ip: '10.0.0.2', ipMask: '255.255.255.0', ipGateway: '10.0.0.1' },
            }).success
        ).toBe(true);
        const issues = (value: unknown): string[] => {
            const parsed = apVlanChangeSchema.safeParse(value);
            return parsed.success ? [] : parsed.error.issues.map((issue) => issue.message);
        };
        expect(issues({})).toEqual(['Send mvlanSetting, voipVlanSetting or both.']);
        expect(issues({ mvlanSetting: { mode: 1 } })).toEqual(['A custom management VLAN needs lanNetworkId.']);
        expect(issues({ voipVlanSetting: { mode: 1, ipType: 0 } })).toHaveLength(2);
        expect(issues({ voipVlanSetting: { mode: 0 } })).toEqual([]);
    });
});
