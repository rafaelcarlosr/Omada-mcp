import { describe, expect, it, vi } from 'vitest';

import { registerStopApPairingWindowTool } from '../../src/tools/stopApPairingWindow.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/stopApPairingWindow', () => {
    it('previews the pairing window, then sends once', async () => {
        const fake = {
            getApPairingWindowResult: vi.fn().mockResolvedValue({ status: 0 }),
            stopApPairingWindow: vi.fn().mockResolvedValue(undefined),
        };
        const harness = toolHarness(registerStopApPairingWindowTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF' })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { pairingWindow: { status: 0 } } },
        });
        expect(fake.stopApPairingWindow).not.toHaveBeenCalled();
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.stopApPairingWindow).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 's1', undefined);
    });
});
