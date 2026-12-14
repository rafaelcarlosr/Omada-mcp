import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { OmadaClient } from '../../src/omadaClient/index.js';
import { OmadaApiError } from '../../src/omadaClient/request.js';
import { registerRebootDeviceTool } from '../../src/tools/rebootDevice.js';

const device = { mac: 'AA-BB-CC-DD-EE-FF', name: 'ap-1', type: 'ap', model: 'EAP610', status: 1, uptime: '4day(s)', ip: '192.0.2.5' };

describe('tools/rebootDevice', () => {
    let handler: (args: unknown) => Promise<CallToolResult>;
    let client: Record<string, ReturnType<typeof vi.fn>>;
    let server: McpServer;

    beforeEach(() => {
        client = {
            listDevices: vi.fn(async () => [device]),
            rebootDevice: vi.fn(async () => undefined),
        };
        server = {
            registerTool: vi.fn((_name, definition, fn) => {
                handler = async (args) => await fn(z.object(definition.inputSchema).parse(args), {});
            }),
        } as unknown as McpServer;
        registerRebootDeviceTool(server, client as unknown as OmadaClient);
    });

    it('registers the rebootDevice tool as destructive', () => {
        expect(server.registerTool).toHaveBeenCalledWith(
            'rebootDevice',
            expect.objectContaining({ annotations: { destructiveHint: true } }),
            expect.any(Function)
        );
    });

    it('previews the target device by default without rebooting', async () => {
        const result = await handler({ deviceMac: 'aa:bb:cc:dd:ee:ff' });
        expect(client.rebootDevice).not.toHaveBeenCalled();
        expect(result.structuredContent).toMatchObject({
            action: 'reboot-device',
            status: 'planned',
            result: { dryRun: true, target: { mac: 'AA-BB-CC-DD-EE-FF', name: 'ap-1', uptime: '4day(s)' } },
        });
        expect(result.structuredContent?.result).not.toHaveProperty('target.ip');
    });

    it('sends one reboot and reports it as submitted', async () => {
        const result = await handler({ deviceMac: 'AA-BB-CC-DD-EE-FF', siteId: 'site-1', dryRun: false });
        expect(client.rebootDevice).toHaveBeenCalledTimes(1);
        expect(client.rebootDevice).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', 'site-1', undefined);
        expect(result.structuredContent).toMatchObject({ status: 'submitted', result: { writeAcknowledged: true } });
    });

    it('refuses a device that is not in the site before sending', async () => {
        await expect(handler({ deviceMac: '11-22-33-44-55-66', dryRun: false })).rejects.toThrow();
        expect(client.rebootDevice).not.toHaveBeenCalled();
    });

    it('surfaces controller rejections', async () => {
        client.rebootDevice.mockRejectedValueOnce(new OmadaApiError(-39001, 'offline'));
        await expect(handler({ deviceMac: 'AA-BB-CC-DD-EE-FF', dryRun: false })).rejects.toThrow('-39001');
    });
});
