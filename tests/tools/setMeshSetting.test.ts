import { describe, expect, it, vi } from 'vitest';

import { registerSetMeshSettingTool } from '../../src/tools/setMeshSetting.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setMeshSetting', () => {
    function fakeClient(initial: unknown) {
        let state = initial;
        return {
            getMeshSetting: vi.fn(async () => state),
            setMeshSetting: vi.fn((body: unknown) => {
                state = body;
                return Promise.resolve(undefined);
            }),
        };
    }

    it('warns when mesh is turned off, then applies and verifies', async () => {
        const fake = fakeClient({ mesh: { meshEnable: true, autoFailoverEnable: true, defGatewayEnable: true, fullSector: true } });
        const harness = toolHarness(registerSetMeshSettingTool, fake);
        const preview = await harness.invoke({ mesh: { meshEnable: false } });
        expect(preview).toMatchObject({ status: 'planned' });
        expect(JSON.stringify(preview)).toContain('go offline');
        await expect(harness.invoke({ mesh: { meshEnable: false }, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.setMeshSetting).toHaveBeenCalledWith(
            { mesh: { meshEnable: false, autoFailoverEnable: true, defGatewayEnable: true, fullSector: true } },
            undefined,
            undefined
        );
        const again = await harness.invoke({ mesh: { fullSector: false } });
        expect(JSON.stringify(again)).toContain('re-provision');
    });

    it('needs a gateway for custom connectivity detection', async () => {
        const fake = fakeClient('odd');
        const harness = toolHarness(registerSetMeshSettingTool, fake);
        await expect(harness.invoke({ mesh: { meshEnable: true, defGatewayEnable: false } })).rejects.toThrow('needs gateway');
        expect(harness.schema().safeParse({ mesh: {} }).success).toBe(false);
        expect(fake.setMeshSetting).not.toHaveBeenCalled();
    });
});
