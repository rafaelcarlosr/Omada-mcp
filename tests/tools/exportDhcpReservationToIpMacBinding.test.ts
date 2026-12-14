import { describe, expect, it, vi } from 'vitest';

import { registerExportDhcpReservationToIpMacBindingTool } from '../../src/tools/exportDhcpReservationToIpMacBinding.js';
import { toolHarness } from '../helpers/toolHarness.js';

const MAC = 'AA-BB-CC-DD-EE-01';

function setup(bindings: Record<string, unknown>[] = []) {
    const fake = {
        getDhcpReservationGrid: vi.fn().mockResolvedValue({ data: [{ mac: MAC, ip: '192.168.0.9', netId: 'n1', netName: 'Default' }] }),
        getGridIpMacBinding: vi.fn(() => Promise.resolve({ data: bindings })),
        exportDhcpReservationToIpMacBinding: vi.fn((mac: string, interfaceId: string) => {
            bindings.push({ id: 'b1', mac, ip: '192.168.0.9', interfaceId });
            return Promise.resolve(undefined);
        }),
    };
    return { fake, harness: toolHarness(registerExportDhcpReservationToIpMacBindingTool, fake) };
}

describe('tools/exportDhcpReservationToIpMacBinding', () => {
    it("previews, exports once to the reservation's network and verifies the binding", async () => {
        const { fake, harness } = setup();
        await expect(harness.invoke({ mac: 'aa:bb:cc:dd:ee:01' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ mac: MAC, dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.exportDhcpReservationToIpMacBinding).toHaveBeenCalledWith(MAC, 'n1', undefined, undefined);
    });

    it('refuses a MAC without a reservation or with a binding already', async () => {
        const { fake, harness } = setup([{ mac: MAC, ip: '192.168.0.9' }]);
        await expect(harness.invoke({ mac: MAC, dryRun: false })).rejects.toThrow('already has an IP-MAC binding');
        await expect(harness.invoke({ mac: 'AA-BB-CC-DD-EE-02' })).rejects.toThrow('No DHCP reservation');
        expect(fake.exportDhcpReservationToIpMacBinding).not.toHaveBeenCalled();
    });
});
