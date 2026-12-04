import { describe, expect, it, vi } from 'vitest';

import { registerSetDhcpSnoopingStatusTool } from '../../src/tools/setDhcpSnoopingStatus.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setDhcpSnoopingStatus', () => {
    it('previews with a warning when enabling, then applies once and verifies', async () => {
        let state = { dhcpSnoopEnable: true };
        const fake = {
            getDhcpSnoopingStatus: vi.fn(async () => state),
            setDhcpSnoopingStatus: vi.fn((body: typeof state) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
        const harness = toolHarness(registerSetDhcpSnoopingStatusTool, fake);
        await expect(harness.invoke({ dhcpSnoopEnable: true })).resolves.toMatchObject({
            status: 'planned',
            result: { warnings: [expect.stringContaining('DHCP')] },
        });
        await expect(harness.invoke({ dhcpSnoopEnable: false, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setDhcpSnoopingStatus).toHaveBeenCalledWith({ dhcpSnoopEnable: false }, undefined, undefined);
    });
});
