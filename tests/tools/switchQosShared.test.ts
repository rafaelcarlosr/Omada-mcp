import { describe, expect, it, vi } from 'vitest';

import { qosRuleSpec, sortQosRule, withDeviceFailures } from '../../src/tools/switchQosShared.js';

describe('tools/switchQosShared', () => {
    it('sorts ports, LAGs, devices and networks', () => {
        expect(
            sortQosRule({
                name: 'r',
                deviceList: [{ mac: 'bb:bb:bb:bb:bb:02', portList: ['1/0/3', '1/0/2'], lagList: [2, 1] }, { mac: 'AA-AA-AA-AA-AA-01' }, 'odd'],
                lanNetworkEntries: [{ networkId: 'n2' }, { networkId: 'n1' }],
            })
        ).toEqual({
            name: 'r',
            deviceList: [{ mac: 'AA-AA-AA-AA-AA-01' }, { mac: 'BB-BB-BB-BB-BB-02', portList: ['1/0/2', '1/0/3'], lagList: [1, 2] }],
            lanNetworkEntries: [{ networkId: 'n1' }, { networkId: 'n2' }],
        });
        expect(sortQosRule({ name: 'plain' })).toEqual({ name: 'plain' });
    });

    it('builds the rule collection spec', async () => {
        const client = { listSwitchQosRules: vi.fn().mockResolvedValue([]) };
        const spec = qosRuleSpec(client as never, 's1', undefined);
        await spec.list();
        expect(client.listSwitchQosRules).toHaveBeenCalledWith('s1', undefined);
        expect(spec.normalize?.({ deviceList: [{ portList: ['b', 'a'] }] })).toEqual({ deviceList: [{ portList: ['a', 'b'] }] });
    });

    it('marks a change some switches did not apply', () => {
        const ok = { applied: { failDevices: [], successDevices: [{ mac: 'm' }] }, verification: { status: 'verified' } };
        expect(withDeviceFailures(ok)).toBe(ok);
        expect(withDeviceFailures({ applied: undefined })).toEqual({ applied: undefined });
        expect(
            withDeviceFailures({ applied: { failDevices: [{ mac: 'm', errCode: -1 }] }, verification: { status: 'verified', attempts: 1 } })
        ).toMatchObject({
            deviceFailures: [{ mac: 'm', errCode: -1 }],
            verification: { status: 'mismatch', attempts: 1 },
        });
        expect(withDeviceFailures({ applied: { failDevices: [{ mac: 'm' }] } })).toMatchObject({ verification: { status: 'mismatch' } });
    });
});
