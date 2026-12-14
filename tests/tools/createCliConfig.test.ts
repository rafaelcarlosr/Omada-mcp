import { describe, expect, it, vi } from 'vitest';

import { registerCreateCliConfigTool } from '../../src/tools/createCliConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/createCliConfig', () => {
    it('previews with the inactive warning, then saves once and verifies the content', async () => {
        const rows: Record<string, unknown>[] = [];
        const details: Record<string, Record<string, unknown>> = {};
        const fake = {
            listCliConfigs: vi.fn(() => Promise.resolve({ data: rows })),
            getCliConfig: vi.fn((_type: number, id: string) => Promise.resolve(details[id])),
            createCliConfig: vi.fn((_type: number, payload: Record<string, unknown>) => {
                rows.push({ id: 'c1', name: payload.name, status: 1 });
                details.c1 = {
                    id: 'c1',
                    ...payload,
                    deviceType: 'switch',
                    status: 1,
                    devices: [{ deviceMac: 'AA-BB-CC-DD-EE-01', deviceName: 'sw', deviceModel: 'SG2008P' }],
                };
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerCreateCliConfigTool, fake);
        const args = { cliType: 1, name: 'lab', cliConfig: '#', devices: [{ deviceMac: 'aa:bb:cc:dd:ee:01' }] };
        const preview = await harness.invoke(args);
        expect(preview).toMatchObject({ status: 'planned' });
        expect(JSON.stringify(preview)).toContain('Saved inactive');
        await expect(harness.invoke({ ...args, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.createCliConfig).toHaveBeenCalledWith(
            1,
            { name: 'lab', cliConfig: '#', devices: [{ deviceMac: 'AA-BB-CC-DD-EE-01' }] },
            undefined,
            undefined
        );
        await expect(harness.invoke({ cliType: 2, name: 'm', cliConfig: '#' })).rejects.toThrow('model');
    });
});
