import { describe, expect, it, vi } from 'vitest';

import { registerReorderSwitchQosRulesTool } from '../../src/tools/reorderSwitchQosRules.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/reorderSwitchQosRules', () => {
    it('previews, then sends the new indexes once and verifies the order', async () => {
        let rules = [
            { id: 'a', index: 1 },
            { id: 'b', index: 2 },
        ];
        const fake = {
            listSwitchQosRules: vi.fn(async () => rules),
            reorderSwitchQosRules: vi.fn((indexes: Record<string, number>) => {
                rules = rules.map((rule) => ({ ...rule, index: indexes[rule.id] }));
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerReorderSwitchQosRulesTool, fake);
        await expect(harness.invoke({ order: ['b', 'a'] })).resolves.toMatchObject({
            status: 'planned',
            result: { before: ['a', 'b'], planned: ['b', 'a'], alreadyMatches: false },
        });
        await expect(harness.invoke({ order: ['b', 'a'], dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.reorderSwitchQosRules).toHaveBeenCalledWith({ b: 1, a: 2 }, undefined, undefined);
        await expect(harness.invoke({ order: ['b', 'a'], dryRun: false })).resolves.toMatchObject({ result: { noOp: true } });
        expect(fake.reorderSwitchQosRules).toHaveBeenCalledTimes(1);
    });

    it('needs every current rule once', async () => {
        const fake = {
            listSwitchQosRules: vi.fn().mockResolvedValue([
                { id: 'a', index: 1 },
                { name: 'no id', index: 2 },
            ]),
            reorderSwitchQosRules: vi.fn(),
        };
        const harness = toolHarness(registerReorderSwitchQosRulesTool, fake);
        await expect(harness.invoke({ order: ['a', 'z'] })).rejects.toThrow('unknown: z; missing: ');
        await expect(harness.invoke({ order: ['a'] })).rejects.toThrow('missing: ');
        expect(harness.schema().safeParse({ order: ['a', 'a'] }).success).toBe(false);
    });
});
