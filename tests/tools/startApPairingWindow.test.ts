import { describe, expect, it, vi } from 'vitest';

import { registerStartApPairingWindowTool } from '../../src/tools/startApPairingWindow.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/startApPairingWindow', () => {
    it('previews the pairing window, then sends once', async () => {
        const fake = {
            getApPairingWindowResult: vi.fn().mockResolvedValue({ status: 0 }),
            startApPairingWindow: vi.fn().mockResolvedValue(undefined),
        };
        const harness = toolHarness(registerStartApPairingWindowTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF' })).resolves.toMatchObject({
            status: 'planned',
            result: { target: { pairingWindow: { status: 0 } } },
        });
        expect(fake.startApPairingWindow).not.toHaveBeenCalled();
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', siteId: 's1', dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.startApPairingWindow).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 's1', undefined);
    });
});
