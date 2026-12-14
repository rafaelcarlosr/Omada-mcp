import { describe, expect, it, vi } from 'vitest';

import { registerListBridgeGroupDevicesTool } from '../../src/tools/listBridgeGroupDevices.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listBridgeGroupDevices', () => {
    it('lists grouped or ungrouped devices with paging', async () => {
        const fake = {
            listBridgeGroupedDevices: vi.fn().mockResolvedValue({ data: [1] }),
            listBridgeUngroupedDevices: vi.fn().mockResolvedValue({ data: [] }),
        };
        const harness = toolHarness(registerListBridgeGroupDevicesTool, fake);
        await expect(harness.invoke({ grouped: true, searchNames: 'ap', tagId: 't1' })).resolves.toEqual({ data: [1] });
        await expect(harness.invoke({ grouped: false, page: 2, pageSize: 5 })).resolves.toEqual({ data: [] });
        expect(fake.listBridgeGroupedDevices).toHaveBeenCalledWith(
            expect.objectContaining({ page: 1, pageSize: 10, searchNames: 'ap', tagId: 't1' }),
            undefined,
            undefined
        );
        expect(fake.listBridgeUngroupedDevices).toHaveBeenCalledWith(expect.objectContaining({ page: 2, pageSize: 5 }), undefined, undefined);
    });
});
