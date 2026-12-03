import { describe, expect, it, vi } from 'vitest';

import { registerStartBatchInterferenceDetectionTool } from '../../src/tools/startBatchInterferenceDetection.js';
import { toolHarness } from '../helpers/toolHarness.js';

const AP = 'AA-BB-CC-DD-EE-02';

function setup(unsupported: string[] = []) {
    let runs = [{ historyId: 'old' }];
    const fake = {
        listInterferenceDetectionAps: vi.fn().mockResolvedValue([{ mac: AP, name: 'ap1', model: 'EAP610', status: 14, scanStatus: 0 }]),
        getInterferenceDetectionUnsupportedAps: vi.fn().mockResolvedValue({ macList: unsupported }),
        listInterferenceDetectionHistory: vi.fn(async () => runs),
        startBatchInterferenceDetection: vi.fn(() => {
            runs = [{ historyId: 'new' }, ...runs];
            return Promise.resolve(undefined);
        }),
    };
    return { fake, harness: toolHarness(registerStartBatchInterferenceDetectionTool, fake) };
}

describe('tools/startBatchInterferenceDetection', () => {
    it('previews the APs, starts once with explicit MACs and reports the new run', async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ apMacs: ['aa:bb:cc:dd:ee:02'], enableWifiInterference: true })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { aps: [{ mac: AP, name: 'ap1' }], checks: { enableWifiInterference: true } } },
        });
        expect(fake.startBatchInterferenceDetection).not.toHaveBeenCalled();
        await expect(
            harness.invoke({ apMacs: [AP], enableWifiInterference: true, enableChannelUtil: false, siteId: 's1', dryRun: false })
        ).resolves.toMatchObject({
            status: 'submitted',
            result: { writeAcknowledged: true, historyId: 'new' },
        });
        expect(fake.startBatchInterferenceDetection).toHaveBeenCalledWith(
            { macList: [AP], enableWifiInterference: true, enableChannelUtil: false },
            's1',
            undefined
        );
    });

    it('omits the history id when the new run cannot be identified', async () => {
        const { fake, harness } = setup();
        fake.listInterferenceDetectionHistory.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('down'));
        await expect(harness.invoke({ apMacs: [AP], enableWifiInterference: true, dryRun: false })).resolves.not.toHaveProperty('result.historyId');
    });

    it('refuses unknown, busy or unsupported APs and runs without checks', async () => {
        const { fake, harness } = setup([AP]);
        await expect(harness.invoke({ apMacs: [AP], enableWifiInterference: true, dryRun: false })).rejects.toThrow(
            'not available for interference detection'
        );
        await expect(harness.invoke({ apMacs: ['AA-BB-CC-DD-EE-09'], enableWifiInterference: true })).rejects.toThrow('not available');
        await expect(harness.invoke({ apMacs: [AP], enableInterference: false })).rejects.toThrow('Enable at least one check');
        expect(fake.startBatchInterferenceDetection).not.toHaveBeenCalled();
        expect(harness.schema().safeParse({ apMacs: [] }).success).toBe(false);
    });
});
