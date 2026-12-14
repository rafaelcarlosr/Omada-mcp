import { describe, expect, it, vi } from 'vitest';

import { registerSetApManagementWlanTool } from '../../src/tools/setApManagementWlan.js';
import { toolHarness } from '../helpers/toolHarness.js';

const base = { status: true, name: 'mgmt', security: 0, broadcast: false };

describe('tools/setApManagementWlan', () => {
    it('previews, then applies once and verifies without comparing the PSK', async () => {
        let state: Record<string, unknown> = { ...base, name: 'old' };
        const fake = {
            getApManagementWlan: vi.fn(async () => state),
            setApManagementWlan: vi.fn((_mac: string, body: Record<string, unknown>) => {
                const { pskSetting: _secret, ...visible } = body;
                state = visible;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetApManagementWlanTool, fake);
        const payload = { ...base, security: 3, pskSetting: { securityKey: 'longsecret1', versionPsk: 2, encryptionPsk: 3 } };
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload })).resolves.toMatchObject({ status: 'planned' });
        const applied = await harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF', payload, dryRun: false });
        expect(applied).toMatchObject({ status: 'verified' });
        expect(fake.setApManagementWlan).toHaveBeenCalledTimes(1);
    });

    it('needs the security section that matches the mode', () => {
        const harness = toolHarness(registerSetApManagementWlanTool, {});
        const parse = (payload: unknown): boolean => harness.schema().safeParse({ apMac: 'AA-BB-CC-DD-EE-FF', payload }).success;
        expect(parse(base)).toBe(true);
        expect(parse({ ...base, security: 3 })).toBe(false);
        expect(parse({ ...base, security: 2 })).toBe(false);
    });
});
