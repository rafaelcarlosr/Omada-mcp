import { describe, expect, it, vi } from 'vitest';

import { registerGetIotAgingTimeTool } from '../../src/tools/getIotAgingTime.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getIotAgingTime', () => {
    it('reads the IoT aging time', async () => {
        const fake = { getIotAgingTime: vi.fn().mockResolvedValue({ agingTime: 30, format: 0 }) };
        await expect(toolHarness(registerGetIotAgingTimeTool, fake).invoke({ siteId: 's1' })).resolves.toEqual({ agingTime: 30, format: 0 });
        expect(fake.getIotAgingTime).toHaveBeenCalledWith('s1', undefined);
    });
});
