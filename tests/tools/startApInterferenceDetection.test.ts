import { describe, expect, it, vi } from 'vitest';

import { registerStartApInterferenceDetectionTool } from '../../src/tools/startApInterferenceDetection.js';
import { toolHarness } from '../helpers/toolHarness.js';

const AP = 'AA-BB-CC-DD-EE-02';

function setup(status = 1) {
    const fake = {
        listInterferenceDetectionAps: vi.fn().mockResolvedValue([{ mac: AP, name: 'ap1', model: 'EAP610', status: 14 }]),
        getApInterferenceDetectionStatus: vi.fn().mockResolvedValue({ status }),
        startApInterferenceDetection: vi.fn().mockResolvedValue(undefined),
    };
    return { fake, harness: toolHarness(registerStartApInterferenceDetectionTool, fake) };
}

describe('tools/startApInterferenceDetection', () => {
    it('previews the AP and its status, then starts once', async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ apMac: AP, enableWifiInterference: true })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { mac: AP, checks: { enableWifiInterference: true }, currentStatus: { status: 1 } } },
        });
        await harness.invoke({ apMac: AP, enableWifiInterference: true, siteId: 's1', dryRun: false });
        expect(fake.startApInterferenceDetection).toHaveBeenCalledWith(AP, { enableWifiInterference: true }, 's1', undefined);
    });

    it('refuses a running detection, unknown APs and runs without checks', async () => {
        const { fake, harness } = setup(2);
        await expect(harness.invoke({ apMac: AP, enableWifiInterference: true, dryRun: false })).rejects.toThrow('already running');
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-09', enableWifiInterference: true })).rejects.toThrow(
            'not available for interference detection'
        );
        await expect(harness.invoke({ apMac: AP })).rejects.toThrow('Enable at least one check');
        expect(fake.startApInterferenceDetection).not.toHaveBeenCalled();
    });
});
