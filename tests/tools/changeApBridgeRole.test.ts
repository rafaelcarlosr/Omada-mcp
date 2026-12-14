import { describe, expect, it, vi } from 'vitest';

import { registerChangeApBridgeRoleTool } from '../../src/tools/changeApBridgeRole.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/changeApBridgeRole', () => {
    it('checks the client is in the bridge group, then sends once', async () => {
        const info = { mainAp: { deviceMac: 'AA-BB-CC-DD-EE-01' }, childAps: [{ deviceMac: 'AA-BB-CC-DD-EE-02' }, { deviceName: 'no mac' }] };
        const fake = { getApBridgeInfo: vi.fn().mockResolvedValue(info), changeApBridgeRole: vi.fn().mockResolvedValue(undefined) };
        const harness = toolHarness(registerChangeApBridgeRoleTool, fake);
        const args = { mainMac: 'AA-BB-CC-DD-EE-01', clientMac: 'aa:bb:cc:dd:ee:02' };
        await expect(harness.invoke(args)).resolves.toMatchObject({ status: 'planned', result: { target: { bridge: info } } });
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'submitted' });
        expect(fake.changeApBridgeRole).toHaveBeenCalledWith('AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02', undefined, undefined);
        await expect(harness.invoke({ ...args, clientMac: 'AA-BB-CC-DD-EE-09', dryRun: false })).rejects.toThrow('is not a client AP');
        fake.getApBridgeInfo.mockResolvedValueOnce(undefined);
        await expect(harness.invoke(args)).rejects.toThrow('is not a client AP');
        expect(fake.changeApBridgeRole).toHaveBeenCalledTimes(1);
    });
});
