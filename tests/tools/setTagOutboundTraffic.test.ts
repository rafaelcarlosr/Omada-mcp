import { describe, expect, it, vi } from 'vitest';

import { registerSetTagOutboundTrafficTool } from '../../src/tools/setTagOutboundTraffic.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setTagOutboundTraffic', () => {
    it('merges classes into the current list and verifies', async () => {
        let state: unknown = { tagConfigList: [{ classType: 2, enable: true, dscp: '8' }] };
        const fake = {
            getQosPolicy: vi.fn(() => state),
            updateTagOutboundTraffic: vi.fn((body: unknown) => {
                state = body;
            }),
        };
        const harness = toolHarness(registerSetTagOutboundTrafficTool, fake);
        await expect(harness.invoke({ classes: [{ classType: 1, enable: false, dscp: '46' }] })).resolves.toMatchObject({
            status: 'planned',
            result: {
                planned: {
                    tagConfigList: [
                        { classType: 1, enable: false, dscp: '46' },
                        { classType: 2, enable: true, dscp: '8' },
                    ],
                },
            },
        });
        await expect(harness.invoke({ classes: [{ classType: 1, enable: false, dscp: '46' }], dryRun: false })).resolves.toMatchObject({
            status: 'verified',
        });
        state = undefined;
        await expect(harness.invoke({ classes: [{ classType: 0, enable: true, dscp: '8' }] })).resolves.toMatchObject({
            result: { planned: { tagConfigList: [{ classType: 0, enable: true, dscp: '8' }] } },
        });
    });
});
