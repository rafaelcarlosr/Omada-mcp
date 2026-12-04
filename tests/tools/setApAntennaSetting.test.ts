import { describe, expect, it, vi } from 'vitest';

import { registerSetApAntennaSettingTool } from '../../src/tools/setApAntennaSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApAntennaSetting', () => {
    it('previews, then applies once and verifies', async () => {
        let state: Record<string, unknown> = { antMode: 0, omniAntState: 2 };
        const fake = {
            getApAntennaSetting: vi.fn(async () => state),
            setApAntennaSetting: vi.fn((_mac: string, body: Record<string, unknown>) => {
                state = { ...state, ...body };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetApAntennaSettingTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload: { antMode: 2 } })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload: { antMode: 2 }, dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.setApAntennaSetting).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', { antMode: 2 }, undefined, undefined);
        expect(harness.schema().safeParse({ apMac: 'AA-BB-CC-DD-EE-FF', payload: {} }).success).toBe(false);
    });
});
