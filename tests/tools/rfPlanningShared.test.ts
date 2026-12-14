import { describe, expect, it, vi } from 'vitest';

import { readExcludedApMacs, readRfPlanningResult } from '../../src/tools/rfPlanningShared.js';

describe('tools/rfPlanningShared', () => {
    it('reads the planning result and refuses a malformed one', async () => {
        const client = { getRadioFrequencyPlanningResult: vi.fn().mockResolvedValueOnce({ status: 1 }).mockResolvedValueOnce('odd') };
        await expect(readRfPlanningResult(client as never, 's1', undefined)).resolves.toEqual({ status: 1 });
        expect(client.getRadioFrequencyPlanningResult).toHaveBeenCalledWith('s1', undefined);
        await expect(readRfPlanningResult(client as never, undefined, undefined)).rejects.toThrow('state cannot be established');
    });

    it('returns excluded AP MACs in dashed form and skips records without one', async () => {
        const client = { listRfPlanningExcludedAps: vi.fn().mockResolvedValue([{ mac: 'aa:bb:cc:dd:ee:01' }, { name: 'x' }]) };
        await expect(readExcludedApMacs(client as never, undefined, undefined)).resolves.toEqual(['AA-BB-CC-DD-EE-01']);
    });
});
