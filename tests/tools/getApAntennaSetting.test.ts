import { describe, expect, it, vi } from 'vitest';

import { registerGetApAntennaSettingTool } from '../../src/tools/getApAntennaSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/getApAntennaSetting', () => {
    it('reads the AP setting', async () => {
        const fake = { getApAntennaSetting: vi.fn().mockResolvedValue({ marker: 1 }) };
        const harness = toolHarness(registerGetApAntennaSettingTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', siteId: 's1' })).resolves.toEqual({ marker: 1 });
        expect(fake.getApAntennaSetting).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 's1', undefined);
    });
});
