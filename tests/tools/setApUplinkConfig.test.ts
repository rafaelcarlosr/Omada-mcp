import { describe, expect, it, vi } from 'vitest';

import { registerSetApUplinkConfigTool } from '../../src/tools/setApUplinkConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApUplinkConfig', () => {
    it('reads the one-item list, previews, then applies once and verifies', async () => {
        let state: Record<string, unknown> = { auto: true };
        const fake = {
            getApUplinkConfig: vi.fn(async () => [state]),
            setApUplinkConfig: vi.fn((_mac: string, body: Record<string, unknown>) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetApUplinkConfigTool, fake);
        const payload = { auto: false, port: '2' };
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        fake.getApUplinkConfig.mockResolvedValueOnce({ auto: false, port: '2' } as never);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(harness.schema().safeParse({ apMac: 'AA-BB-CC-DD-EE-FF', payload: { auto: false } }).success).toBe(false);
    });
});
