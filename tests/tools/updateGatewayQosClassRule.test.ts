import { describe, expect, it, vi } from 'vitest';

import { registerUpdateGatewayQosClassRuleTool } from '../../src/tools/updateGatewayQosClassRule.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateGatewayQosClassRule', () => {
    it('merges changes into the current rule and verifies', async () => {
        const rows: Record<string, unknown>[] = [
            { id: 'r1', enable: false, ipVersion: 0, localIp: 'g1', remoteIp: 'g1', dscp: 'any', serviceType: 'BI-ST-HTTP', classType: 2 },
        ];
        const fake = {
            getGatewayQosClassRules: vi.fn(() => ({ data: rows })),
            updateGatewayQosClassRule: vi.fn((_id: string, body: Record<string, unknown>) => {
                Object.assign(rows[0] as object, body);
            }),
        };
        const harness = toolHarness(registerUpdateGatewayQosClassRuleTool, fake);
        await expect(harness.invoke({ ruleId: 'r1', changes: {} })).rejects.toThrow('at least one field');
        await expect(harness.invoke({ ruleId: 'r1', changes: { classType: 3 } })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ ruleId: 'r1', changes: { dscp: '46', classType: 3 }, dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.updateGatewayQosClassRule.mock.calls[0]?.[1]).toEqual({
            enable: false,
            ipVersion: 0,
            localIp: 'g1',
            remoteIp: 'g1',
            dscp: '46',
            serviceType: 'BI-ST-HTTP',
            classType: 3,
        });
    });
});
