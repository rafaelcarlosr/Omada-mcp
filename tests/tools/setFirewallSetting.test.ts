import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { OmadaClient } from '../../src/omadaClient/index.js';
import { registerSetFirewallSettingTool } from '../../src/tools/setFirewallSetting.js';

const current = {
    icmp: 30,
    other: 600,
    tcpClose: 10,
    tcpCloseWait: 60,
    tcpEstablished: 7440,
    tcpFinWait: 120,
    tcpLastAck: 30,
    tcpSynReceive: 60,
    tcpSynSent: 120,
    tcpTimeWait: 120,
    udpOther: 60,
    udpStream: 180,
    broadcastPing: false,
    receiveRedirects: false,
    sendRedirects: true,
    synCookies: true,
};

describe('tools/setFirewallSetting', () => {
    let handler: (args: unknown) => Promise<CallToolResult>;
    let state: Record<string, unknown>;
    let client: Record<string, ReturnType<typeof vi.fn>>;

    beforeEach(() => {
        state = { ...current, unrelated: 'kept-out' };
        client = {
            getFirewallSetting: vi.fn(async () => ({ ...state })),
            setFirewallSetting: vi.fn((body: Record<string, unknown>) => {
                state = { ...state, ...body };
                return Promise.resolve(undefined);
            }),
        };
        const server = {
            registerTool: vi.fn((_name, definition, fn) => {
                handler = async (args) => await fn(z.object(definition.inputSchema).parse(args), {});
            }),
        } as unknown as McpServer;
        registerSetFirewallSettingTool(server, client as unknown as OmadaClient);
    });

    it('previews the merged settings without writing, showing synCookies unmasked', async () => {
        const result = await handler({ payload: { icmp: 45 } });
        expect(client.setFirewallSetting).not.toHaveBeenCalled();
        expect(result.structuredContent).toMatchObject({
            status: 'planned',
            result: { dryRun: true, before: { synCookies: true }, planned: { ...current, icmp: 45 } },
        });
    });

    it('sends the complete documented object once and verifies by readback', async () => {
        const result = await handler({ payload: { icmp: 45, broadcastPing: true }, siteId: 'site-1', dryRun: false });
        expect(client.setFirewallSetting).toHaveBeenCalledWith({ ...current, icmp: 45, broadcastPing: true }, 'site-1', undefined);
        expect(result.structuredContent).toMatchObject({ status: 'verified' });
    });

    it('validates fields against the official schema', async () => {
        await expect(handler({ payload: {} })).rejects.toThrow('At least one firewall setting is required.');
        await expect(handler({ payload: { icmp: 0 } })).rejects.toThrow();
        await expect(handler({ payload: { unknown: 1 } })).rejects.toThrow();
        expect(client.getFirewallSetting).not.toHaveBeenCalled();
    });
});
