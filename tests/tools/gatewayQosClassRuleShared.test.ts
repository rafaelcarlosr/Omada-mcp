import { describe, expect, it, vi } from 'vitest';

import { classRuleSpec } from '../../src/tools/gatewayQosClassRuleShared.js';

describe('tools/gatewayQosClassRuleShared', () => {
    it('reads every class rule and skips the name check', async () => {
        const client = { getGatewayQosClassRules: vi.fn().mockResolvedValue({ data: [] }) };
        const spec = classRuleSpec(client as never, 's1', undefined);
        await spec.list();
        expect(client.getGatewayQosClassRules).toHaveBeenCalledWith(1, 1000, 's1', undefined);
        expect(spec.nameKey).toBeNull();
    });
});
