import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import type { OmadaClient } from '../../src/omadaClient/index.js';
import { registerSetAccessControlTool } from '../../src/tools/setAccessControl.js';

type State = Record<string, unknown>;

const off = { preAuthAccessEnable: false, preAuthAccessPolicies: [], freeAuthClientEnable: false, freeAuthClientPolicies: [] };
const on = {
    preAuthAccessEnable: true,
    preAuthAccessPolicies: [{ type: 1, ip: '192.0.2.0', subnetMask: 24 }],
    freeAuthClientEnable: false,
    freeAuthClientPolicies: [],
};

describe('tools/setAccessControl', () => {
    let handler: (args: unknown) => Promise<CallToolResult>;
    let state: State;
    let client: Record<string, ReturnType<typeof vi.fn>>;

    beforeEach(() => {
        state = { ...off };
        client = {
            getAccessControl: vi.fn(async () => ({ ...state })),
            // Like 6.3: the controller adds an idInt to each policy and keeps a list sent while its feature is off.
            setAccessControl: vi.fn((body: State) => {
                const keepPolicies = body.preAuthAccessEnable === false;
                state = {
                    ...state,
                    ...body,
                    preAuthAccessPolicies: keepPolicies
                        ? state.preAuthAccessPolicies
                        : ((body.preAuthAccessPolicies as State[] | undefined) ?? []).map((policy, index) => ({ idInt: index + 1, ...policy })),
                };
                return Promise.resolve(undefined);
            }),
        };
        const server = {
            registerTool: vi.fn((_name, definition, fn) => {
                handler = async (args) => await fn(z.object(definition.inputSchema).parse(args), {});
            }),
        } as unknown as McpServer;
        registerSetAccessControlTool(server, client as unknown as OmadaClient);
    });

    it('previews the current settings by default', async () => {
        const result = await handler({ payload: on });
        expect(client.setAccessControl).not.toHaveBeenCalled();
        expect(result.structuredContent).toMatchObject({
            action: 'set-access-control',
            status: 'planned',
            result: { dryRun: true, before: off, alreadyMatches: false },
        });
    });

    it('applies once and verifies policies by readback, ignoring controller-added ids', async () => {
        const result = await handler({ payload: on, siteId: 'site-1', dryRun: false });
        expect(client.setAccessControl).toHaveBeenCalledWith(on, 'site-1', undefined);
        expect(result.structuredContent).toMatchObject({ status: 'verified' });
    });

    it('reports a mismatch when policies sent with the feature off are kept', async () => {
        state = { ...on };
        await handler({ payload: on, dryRun: false });
        const result = await handler({ payload: off, dryRun: false });
        expect(result.structuredContent).toMatchObject({ status: 'mismatch' });
    });

    it('rejects an enabled feature without a policy list before reading', async () => {
        await expect(handler({ payload: { preAuthAccessEnable: true, freeAuthClientEnable: false } })).rejects.toThrow(
            'preAuthAccessPolicies is required'
        );
        expect(client.getAccessControl).not.toHaveBeenCalled();
    });
});
