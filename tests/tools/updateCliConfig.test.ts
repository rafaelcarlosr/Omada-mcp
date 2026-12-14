import { describe, expect, it, vi } from 'vitest';

import { registerUpdateCliConfigTool } from '../../src/tools/updateCliConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/updateCliConfig', () => {
    const setup = (status: number) => {
        const detail: Record<string, unknown> = {
            id: 'c1',
            name: 'lab',
            description: 'd',
            cliConfig: '#',
            deviceType: 'switch',
            status,
            devices: [{ deviceMac: 'AA-BB-CC-DD-EE-01', deviceName: 'sw', deviceModel: 'SG2008P', variableMap: { v: '1' } }],
        };
        const fake = {
            listCliConfigs: vi.fn(() => Promise.resolve({ data: [{ id: 'c1', name: detail.name, status }] })),
            getCliConfig: vi.fn(() => Promise.resolve({ ...detail })),
            updateCliConfig: vi.fn((_type: number, _id: string, payload: Record<string, unknown>) => {
                Object.assign(detail, payload);
                return Promise.resolve(undefined);
            }),
        };
        return { fake, harness: toolHarness(registerUpdateCliConfigTool, fake) };
    };

    it('sends the current fields back with the change and verifies it', async () => {
        const { fake, harness } = setup(1);
        await expect(harness.invoke({ cliType: 1, configId: 'c1', cliConfig: '# new' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ cliType: 1, configId: 'c1', cliConfig: '# new', dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        expect(fake.updateCliConfig).toHaveBeenCalledWith(
            1,
            'c1',
            { name: 'lab', description: 'd', cliConfig: '# new', devices: [{ deviceMac: 'AA-BB-CC-DD-EE-01', variableMap: { v: '1' } }] },
            undefined,
            undefined
        );
    });

    it('refuses a change that does not fit the CLI type before previewing', async () => {
        const { fake, harness } = setup(1);
        await expect(harness.invoke({ cliType: 1, configId: 'c1', model: 'SG2008P' })).rejects.toThrow('only to a model CLI');
        expect(fake.updateCliConfig).not.toHaveBeenCalled();
    });

    it('refuses an active configuration and an empty change', async () => {
        const { fake, harness } = setup(0);
        await expect(harness.invoke({ cliType: 1, configId: 'c1', name: 'x', dryRun: false })).rejects.toThrow('active');
        await expect(harness.invoke({ cliType: 1, configId: 'c1' })).rejects.toThrow('at least one field');
        expect(fake.updateCliConfig).not.toHaveBeenCalled();
    });
});
