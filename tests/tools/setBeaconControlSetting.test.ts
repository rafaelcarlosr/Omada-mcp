import { describe, expect, it, vi } from 'vitest';

import { registerSetBeaconControlSettingTool } from '../../src/tools/setBeaconControlSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setBeaconControlSetting', () => {
    it('sends each changed section merged over its current values and verifies it', async () => {
        let state: Record<string, Record<string, unknown>> = {
            beaconControl: {
                beaconIntvMode2g: 0,
                dtimPeriod2g: 1,
                rtsThreshold2g: 2347,
                dtimPeriod5g: 1,
                rtsThreshold5g: 2347,
                dtimPeriod6g: 1,
                rtsThreshold6g: 2347,
            },
            airtimeFairness: { enable2g: false, enable5g: false, enable6g: false },
        };
        const fake = {
            getBeaconControlSetting: vi.fn(async () => state),
            setBeaconControlSetting: vi.fn((body: typeof state) => {
                state = { ...state, ...body };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetBeaconControlSettingTool, fake);
        await expect(harness.invoke({ beaconControl: { dtimPeriod5g: 3 } })).resolves.toMatchObject({ status: 'planned' });
        await expect(
            harness.invoke({ beaconControl: { dtimPeriod5g: 3 }, airtimeFairness: { enable2g: true }, dryRun: false })
        ).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.setBeaconControlSetting).toHaveBeenCalledWith(
            {
                beaconControl: {
                    beaconIntvMode2g: 0,
                    dtimPeriod2g: 1,
                    rtsThreshold2g: 2347,
                    dtimPeriod5g: 3,
                    rtsThreshold5g: 2347,
                    dtimPeriod6g: 1,
                    rtsThreshold6g: 2347,
                },
                airtimeFairness: { enable2g: true, enable5g: false, enable6g: false },
            },
            undefined,
            undefined
        );
    });

    it('refuses an empty change and out-of-range values', async () => {
        const fake = { getBeaconControlSetting: vi.fn(), setBeaconControlSetting: vi.fn() };
        const harness = toolHarness(registerSetBeaconControlSettingTool, fake);
        await expect(harness.invoke({ beaconControl: {} })).rejects.toThrow('at least one');
        expect(harness.schema().safeParse({ beaconControl: { dtimPeriod2g: 0 } }).success).toBe(false);
        expect(fake.getBeaconControlSetting).not.toHaveBeenCalled();
    });
});
