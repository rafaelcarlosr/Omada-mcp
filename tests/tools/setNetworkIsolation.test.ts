import { describe, expect, it, vi } from 'vitest';

import { registerSetNetworkIsolationTool } from '../../src/tools/setNetworkIsolation.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setNetworkIsolation', () => {
    it('refuses unknown networks, previews and applies with readback', async () => {
        const rows = [{ id: 'n1', isolation: false }];
        const fake = {
            listIsolationInterfaces: vi.fn(() => rows),
            setNetworkIsolation: vi.fn((ids: string[], isolation: boolean) => {
                for (const row of rows) if (ids.includes(row.id)) row.isolation = isolation;
            }),
        };
        const harness = toolHarness(registerSetNetworkIsolationTool, fake);
        await expect(harness.invoke({ networkIds: ['nx'], isolation: true })).rejects.toThrow('No isolatable network nx');
        await expect(harness.invoke({ networkIds: ['n1', 'n1'], isolation: true })).resolves.toMatchObject({
            status: 'planned',
            result: { before: { n1: false }, planned: { n1: true } },
        });
        await expect(harness.invoke({ networkIds: ['n1'], isolation: true, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setNetworkIsolation).toHaveBeenCalledWith(['n1'], true, undefined, undefined);
    });
});
