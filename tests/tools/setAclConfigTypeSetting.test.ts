import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { OmadaClient } from '../../src/omadaClient/index.js';
import { OmadaApiError } from '../../src/omadaClient/request.js';
import { registerSetAclConfigTypeSettingTool } from '../../src/tools/setAclConfigTypeSetting.js';

describe('tools/setAclConfigTypeSetting', () => {
    let handler: (args: unknown) => Promise<CallToolResult>;
    let state: { mode: number };
    let client: Record<string, ReturnType<typeof vi.fn>>;

    beforeEach(() => {
        state = { mode: 1 };
        client = {
            getAclConfigTypeSetting: vi.fn(async () => ({ ...state })),
            setAclConfigTypeSetting: vi.fn((body: { mode: number }) => {
                state = { ...body };
                return Promise.resolve(undefined);
            }),
        };
        const server = {
            registerTool: vi.fn((_name, definition, fn) => {
                handler = async (args) => await fn(z.object(definition.inputSchema).parse(args), {});
            }),
        } as unknown as McpServer;
        registerSetAclConfigTypeSettingTool(server, client as unknown as OmadaClient);
    });

    it('previews the current mode and the difference by default', async () => {
        const result = await handler({ mode: 0 });
        expect(client.setAclConfigTypeSetting).not.toHaveBeenCalled();
        expect(result.structuredContent).toMatchObject({
            action: 'set-acl-config-type-setting',
            target: 'default-site',
            status: 'planned',
            result: { dryRun: true, before: { mode: 1 }, planned: { mode: 0 }, alreadyMatches: false },
        });
    });

    it('applies once and verifies the mode by readback', async () => {
        const result = await handler({ mode: 0, dryRun: false, siteId: 'site-1' });
        expect(client.setAclConfigTypeSetting).toHaveBeenCalledTimes(1);
        expect(client.setAclConfigTypeSetting).toHaveBeenCalledWith({ mode: 0 }, 'site-1', undefined);
        expect(result.structuredContent).toMatchObject({ status: 'verified', result: { verification: { status: 'verified' } } });
    });

    it('sends nothing when the mode already matches', async () => {
        const result = await handler({ mode: 1, dryRun: false });
        expect(client.setAclConfigTypeSetting).not.toHaveBeenCalled();
        expect(result.structuredContent).toMatchObject({ status: 'verified', result: { noOp: true } });
    });

    it('reports a mismatch when the controller keeps the old mode', async () => {
        client.setAclConfigTypeSetting.mockResolvedValueOnce(undefined);
        const result = await handler({ mode: 0, dryRun: false });
        expect(result.structuredContent).toMatchObject({ status: 'mismatch' });
    });

    it('surfaces controller rejections', async () => {
        client.setAclConfigTypeSetting.mockRejectedValueOnce(new OmadaApiError(-1001, 'rejected'));
        await expect(handler({ mode: 0, dryRun: false })).rejects.toThrow('(errorCode -1001): rejected');
    });
});
