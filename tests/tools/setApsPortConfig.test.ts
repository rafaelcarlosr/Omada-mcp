import { describe, expect, it, vi } from 'vitest';

import { registerSetApsPortConfigTool } from '../../src/tools/setApsPortConfig.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/setApsPortConfig', () => {
    it('previews the port VLANs, then sends once and reports what was accepted', async () => {
        const fake = {
            listApPortVlans: vi.fn().mockResolvedValue([{ portId: '1' }]),
            setApsPortConfig: vi.fn().mockResolvedValue(undefined),
        };
        const harness = toolHarness(registerSetApsPortConfigTool, fake);
        const payload = { lanPortList: ['1'], status: true };
        await expect(harness.invoke({ apMacs: ['AA-BB-CC-DD-EE-01'], payload })).resolves.toMatchObject({
            status: 'planned',
            result: { before: { 'AA-BB-CC-DD-EE-01': [{ portId: '1' }] } },
        });
        const applied = await harness.invoke({ apMacs: ['AA-BB-CC-DD-EE-01'], payload, dryRun: false });
        expect(applied).toMatchObject({ result: { verification: { status: 'unverifiable' } } });
        expect(applied.result).not.toHaveProperty('before');
        expect(fake.setApsPortConfig).toHaveBeenCalledWith({ ...payload, apMacList: ['AA-BB-CC-DD-EE-01'] }, undefined, undefined);
    });

    it('refuses incomplete VLAN choices', () => {
        const harness = toolHarness(registerSetApsPortConfigTool, {});
        const parse = (payload: unknown): boolean => harness.schema().safeParse({ apMacs: ['AA-BB-CC-DD-EE-01'], payload }).success;
        expect(parse({ lanPortList: ['1'], custom: true })).toBe(false);
        expect(parse({ lanPortList: ['1'], custom: true, tagged: '10' })).toBe(true);
        expect(parse({ lanPortList: ['1'], localVlanEnable: true })).toBe(false);
        expect(parse({ lanPortList: ['1'], localVlanEnable: true, localVlanId: 10 })).toBe(true);
    });
});
