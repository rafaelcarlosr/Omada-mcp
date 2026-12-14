import { describe, expect, it, vi } from 'vitest';

import { cliConfigSpec, normalizeCliDevices, refuseActiveCli } from '../../src/tools/cliConfigShared.js';

describe('tools/cliConfigShared', () => {
    it('lists one 1000-row page and reads details for verification', async () => {
        const client = { listCliConfigs: vi.fn().mockResolvedValue({ data: [] }), getCliConfig: vi.fn().mockResolvedValue({ id: 'c1' }) };
        const spec = cliConfigSpec(client as never, 2, 's1', undefined);
        await spec.list();
        await spec.detail?.('c1');
        expect(client.listCliConfigs).toHaveBeenCalledWith(2, 1, 1000, 's1', undefined);
        expect(client.getCliConfig).toHaveBeenCalledWith(2, 'c1', 's1', undefined);
    });

    it('dashes device MACs and refuses active configurations', () => {
        expect(normalizeCliDevices({ devices: [{ deviceMac: 'aa:bb:cc:dd:ee:01' }] })).toEqual({ devices: [{ deviceMac: 'AA-BB-CC-DD-EE-01' }] });
        expect(normalizeCliDevices({ name: 'x' })).toEqual({ name: 'x' });
        expect(() => refuseActiveCli({ status: 0 })).toThrow('active');
        expect(() => refuseActiveCli({ status: 1 })).not.toThrow();
    });
});
