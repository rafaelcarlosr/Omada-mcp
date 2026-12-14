import { describe, expect, it, vi } from 'vitest';

import { registerDeleteCliConfigTool } from '../../src/tools/deleteCliConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteCliConfig', () => {
    it('deletes an inactive configuration once and verifies it is gone', async () => {
        let rows = [{ id: 'c1', name: 'lab', status: 1 }];
        const fake = {
            listCliConfigs: vi.fn(() => Promise.resolve({ data: rows })),
            getCliConfig: vi.fn(),
            deleteCliConfig: vi.fn(() => {
                rows = [];
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerDeleteCliConfigTool, fake);
        await expect(harness.invoke({ cliType: 0, configId: 'c1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ cliType: 0, configId: 'c1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteCliConfig).toHaveBeenCalledWith(0, 'c1', undefined, undefined);
    });

    it('refuses an active configuration', async () => {
        const fake = {
            listCliConfigs: vi.fn(() => Promise.resolve({ data: [{ id: 'c1', status: 0 }] })),
            getCliConfig: vi.fn(),
            deleteCliConfig: vi.fn(),
        };
        await expect(toolHarness(registerDeleteCliConfigTool, fake).invoke({ cliType: 0, configId: 'c1', dryRun: false })).rejects.toThrow('active');
        expect(fake.deleteCliConfig).not.toHaveBeenCalled();
    });
});
