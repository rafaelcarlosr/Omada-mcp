import { describe, expect, it, vi } from 'vitest';

import { registerDeleteGatewayQosClassRuleTool } from '../../src/tools/deleteGatewayQosClassRule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteGatewayQosClassRule', () => {
    it('previews and deletes with readback', async () => {
        let rows: Record<string, unknown>[] = [{ id: 'r1', classType: 2 }];
        const fake = {
            getGatewayQosClassRules: vi.fn(() => ({ data: rows })),
            deleteGatewayQosClassRule: vi.fn((id: string) => {
                rows = rows.filter((row) => row.id !== id);
            }),
        };
        const harness = toolHarness(registerDeleteGatewayQosClassRuleTool, fake);
        await expect(harness.invoke({ ruleId: 'r1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ruleId: 'r1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteGatewayQosClassRule).toHaveBeenCalledTimes(1);
    });
});
