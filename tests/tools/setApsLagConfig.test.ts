import { describe, expect, it, vi } from 'vitest';

import { registerSetApsLagConfigTool } from '../../src/tools/setApsLagConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApsLagConfig', () => {
    it('lists the APs the controller refused inside a successful answer', async () => {
        const fake = {
            getApLagConfig: vi.fn().mockResolvedValue({ supportTrunkSetting: false }),
            setApsLagConfig: vi.fn().mockResolvedValue({
                configResultList: [
                    {
                        mac: 'AA-BB-CC-DD-EE-01',
                        errorCode: 0,
                        apConfigResultSettings: { trunkSetting: { errorCode: -39413, msg: 'The AP does not support LAG.' } },
                    },
                ],
            }),
        };
        const harness = toolHarness(registerSetApsLagConfigTool, fake);
        await expect(harness.invoke({ apMacs: ['AA-BB-CC-DD-EE-01'], payload: { enable: false } })).resolves.toMatchObject({ status: 'planned' });
        const applied = await harness.invoke({ apMacs: ['AA-BB-CC-DD-EE-01'], payload: { enable: false, mode: 0 }, dryRun: false });
        expect(applied).toMatchObject({ result: { failures: [{ mac: 'AA-BB-CC-DD-EE-01', errorCode: -39413, setting: 'trunkSetting' }] } });
        expect(applied.status).not.toBe('verified');
        expect(fake.setApsLagConfig).toHaveBeenCalledWith({ enable: false, mode: 0, apMacList: ['AA-BB-CC-DD-EE-01'] }, undefined, undefined);
    });
});
