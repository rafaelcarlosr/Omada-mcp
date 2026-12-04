import { describe, expect, it, vi } from 'vitest';

import { registerSetApLagConfigTool } from '../../src/tools/setApLagConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApLagConfig', () => {
    it('previews, then applies once and verifies', async () => {
        let state: Record<string, unknown> = { supportTrunkSetting: true, enable: false, mode: 0 };
        const fake = {
            getApLagConfig: vi.fn(async () => state),
            setApLagConfig: vi.fn((_mac: string, body: Record<string, unknown>) => {
                state = { ...state, ...body };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetApLagConfigTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload: { enable: true } })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload: { enable: true }, dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.setApLagConfig).toHaveBeenCalledTimes(1);
        expect(harness.schema().safeParse({ apMac: 'AA-BB-CC-DD-EE-FF', payload: {} }).success).toBe(false);
    });

    it('refuses an AP without LAG before sending', async () => {
        const fake = { getApLagConfig: vi.fn().mockResolvedValue({ supportTrunkSetting: false }), setApLagConfig: vi.fn() };
        const harness = toolHarness(registerSetApLagConfigTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload: { enable: true }, dryRun: false })).rejects.toThrow(
            'does not support LAG'
        );
        expect(fake.setApLagConfig).not.toHaveBeenCalled();
    });
});
