import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadEnvModule() {
    return await import('../src/env.js');
}

describe('env loader', () => {
    beforeEach(() => {
        vi.resetModules();
        vi.clearAllMocks();
    });

    it('loads base env and local overrides when available', async () => {
        const configMock = vi.fn();
        const existsMock = vi.fn().mockReturnValue(true);

        vi.doMock('dotenv', () => ({
            config: configMock,
        }));
        vi.doMock('node:fs', () => ({
            existsSync: existsMock,
        }));

        await loadEnvModule();

        expect(configMock).toHaveBeenNthCalledWith(1, { path: '.env', quiet: true });
        expect(configMock).toHaveBeenNthCalledWith(2, { path: '.env.local', override: true, quiet: true });
        expect(existsMock).toHaveBeenCalledWith('.env.local');
    });

    it('skips local overrides when file is missing', async () => {
        const configMock = vi.fn();
        const existsMock = vi.fn().mockReturnValue(false);

        vi.doMock('dotenv', () => ({
            config: configMock,
        }));
        vi.doMock('node:fs', () => ({
            existsSync: existsMock,
        }));

        await loadEnvModule();

        expect(configMock).toHaveBeenCalledTimes(1);
        expect(configMock).toHaveBeenCalledWith({ path: '.env', quiet: true });
    });

    it('loads a real .env without writing to stdout, which carries the stdio MCP stream', async () => {
        const startDir = process.cwd();
        const dir = mkdtempSync(join(tmpdir(), 'omada-env-'));
        writeFileSync(join(dir, '.env'), 'OMADA_ENV_TEST_VALUE=loaded\n');
        const stdout = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
        const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
        vi.doUnmock('dotenv');
        vi.doUnmock('node:fs');
        try {
            process.chdir(dir);
            await loadEnvModule();
            expect(process.env.OMADA_ENV_TEST_VALUE).toBe('loaded');
            expect(stdout).not.toHaveBeenCalled();
            expect(log).not.toHaveBeenCalled();
        } finally {
            process.chdir(startDir);
            stdout.mockRestore();
            log.mockRestore();
            delete process.env.OMADA_ENV_TEST_VALUE;
            rmSync(dir, { recursive: true, force: true });
        }
    });
});
