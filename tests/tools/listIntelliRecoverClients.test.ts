import { describe, expect, it, vi } from 'vitest';

import { registerListIntelliRecoverClientsTool } from '../../src/tools/listIntelliRecoverClients.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listIntelliRecoverClients', () => {
    it('lists monitored clients, or eligible ones with eligible:true', async () => {
        const fake = {
            listMonitoredClients: vi.fn().mockResolvedValue({ data: ['m'] }),
            listEligibleMonitorClients: vi.fn().mockResolvedValue({ data: ['e'] }),
        };
        const harness = toolHarness(registerListIntelliRecoverClientsTool, fake);
        await expect(harness.invoke({})).resolves.toEqual({ data: ['m'] });
        await expect(harness.invoke({ eligible: true, page: 2 })).resolves.toEqual({ data: ['e'] });
        expect(fake.listEligibleMonitorClients).toHaveBeenCalledWith(2, 10, undefined, undefined);
    });
});
