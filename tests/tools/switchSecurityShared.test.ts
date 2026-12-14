import { describe, expect, it, vi } from 'vitest';

import {
    compactEntry,
    compactSwitch,
    entryForSwitch,
    entrySpec,
    portNumbers,
    refuseUnselectablePorts,
    requireSelectablePorts,
} from '../../src/tools/switchSecurityShared.js';

const sw = { mac: 'AA-BB-CC-DD-EE-01', unSelectedablePorts: [{ port: 1 }, { port: 8 }], ports: [{ port: 2, name: 'p2', extra: 1 }], allPorts: [1] };

describe('tools/switchSecurityShared', () => {
    it('compacts entries and switches', () => {
        expect(compactEntry({ id: 'e', allPorts: [], allLags: [], oswStack: {} })).toEqual({ id: 'e' });
        expect(compactSwitch(sw)).toEqual({ mac: sw.mac, unSelectedablePorts: sw.unSelectedablePorts, ports: [{ port: 2, name: 'p2' }] });
        expect(compactSwitch({ mac: 'x' })).toEqual({ mac: 'x', ports: [] });
    });

    it('sorts port numbers and normalises entries', async () => {
        expect(portNumbers([{ port: 3, function: 2 }, { port: 2 }, { name: 'none' }])).toEqual([{ port: 2 }, { port: 3 }]);
        expect(portNumbers(undefined)).toEqual([]);
        const list = vi.fn().mockResolvedValue([]);
        const spec = entrySpec('entry', list);
        await spec.list();
        expect(list).toHaveBeenCalled();
        expect(spec.normalize?.({ mac: 'aa:bb:cc:dd:ee:01', ports: [{ port: 3 }, { port: 2 }] })).toEqual({
            mac: 'AA-BB-CC-DD-EE-01',
            ports: [{ port: 2 }, { port: 3 }],
        });
        expect(spec.normalize?.({ id: 'x' })).toEqual({ id: 'x', ports: [] });
    });

    it('refuses unsupported switches and unselectable ports', () => {
        expect(requireSelectablePorts([sw], 'aa:bb:cc:dd:ee:01', [2], 'DHCP snooping')).toMatchObject({ mac: sw.mac });
        expect(() => requireSelectablePorts([sw, { name: 'no mac' }], 'AA-BB-CC-DD-EE-09', [2], 'DHCP snooping')).toThrow(
            'is not offered for DHCP snooping'
        );
        expect(() => requireSelectablePorts([sw], sw.mac, [2, 8], 'ARP detection')).toThrow(
            'Ports 8 of AA-BB-CC-DD-EE-01 are uplink or downlink ports'
        );
        expect(() => refuseUnselectablePorts({ mac: 'm' }, [1], 'x')).not.toThrow();
    });

    it('finds the entry of one switch', () => {
        expect(entryForSwitch([{ id: 'e', mac: 'aa:bb:cc:dd:ee:01' }, { id: 'n' }], sw.mac)).toEqual({ id: 'e', mac: 'aa:bb:cc:dd:ee:01' });
        expect(entryForSwitch([], sw.mac)).toBeUndefined();
    });
});
