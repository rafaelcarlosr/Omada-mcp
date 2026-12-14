import { describe, expect, it, vi } from 'vitest';

import { registerCreateGatewayQosClassRuleTool } from '../../src/tools/createGatewayQosClassRule.js';
import { toolHarness } from '../helpers/toolHarness.js';

const payload = { enable: false, ipVersion: 0, localIp: 'g1', remoteIp: 'g1', dscp: 'any', serviceType: 'BI-ST-HTTP', classType: 2 };

describe('tools/createGatewayQosClassRule', () => {
    it('previews and creates with readback', async () => {
        const rows: Record<string, unknown>[] = [];
        const fake = {
            getGatewayQosClassRules: vi.fn(() => ({ data: rows })),
            createGatewayQosClassRule: vi.fn(() => {
                rows.push({ id: 'r1', ...payload });
                return 'r1';
            }),
        };
        const harness = toolHarness(registerCreateGatewayQosClassRuleTool, fake);
        await expect(harness.invoke({ payload })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ payload, dryRun: false })).resolves.toMatchObject({ status: 'verified', result: { createdId: 'r1' } });
    });
});
