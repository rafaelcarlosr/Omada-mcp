import { describe, expect, it, vi } from 'vitest';

import { apConfigFailures, runApBatch } from '../../src/tools/apBatchShared.js';

describe('tools/apBatchShared', () => {
    it('collects AP and per-setting failures from configResultList', () => {
        expect(
            apConfigFailures({
                configResultList: [
                    {
                        mac: 'aa:bb:cc:dd:ee:01',
                        errorCode: 0,
                        apConfigResultSettings: { trunkSetting: { errorCode: -39413, msg: 'no LAG' }, other: { errorCode: 0 }, odd: 1 },
                    },
                    { mac: 'AA-BB-CC-DD-EE-02', errorCode: -1, msg: 'offline' },
                    { errorCode: -2 },
                    { mac: 'AA-BB-CC-DD-EE-03' },
                ],
            })
        ).toEqual([
            { mac: 'AA-BB-CC-DD-EE-01', errorCode: -39413, msg: 'no LAG', setting: 'trunkSetting' },
            { mac: 'AA-BB-CC-DD-EE-02', errorCode: -1, msg: 'offline' },
            { mac: 'unknown', errorCode: -2 },
        ]);
        expect(apConfigFailures(undefined)).toEqual([]);
        expect(apConfigFailures({ configResultList: 'odd' })).toEqual([]);
    });

    it('previews each AP, then verifies the APs the controller accepted', async () => {
        const state: Record<string, Record<string, unknown>> = { 'AA-BB-CC-DD-EE-01': { enable: false }, 'AA-BB-CC-DD-EE-02': { enable: false } };
        const read = vi.fn(async (mac: string) => state[mac]);
        const write = vi.fn(() => {
            state['AA-BB-CC-DD-EE-01'] = { enable: true };
            return Promise.resolve({ configResultList: [{ mac: 'AA-BB-CC-DD-EE-02', errorCode: -39413, msg: 'no LAG' }] });
        });
        const input = {
            label: 'AP LAG',
            macs: ['aa:bb:cc:dd:ee:01', 'AA-BB-CC-DD-EE-02'],
            planned: { enable: true },
            read,
            requested: { enable: true },
            write,
        };
        await expect(runApBatch({ ...input, dryRun: true, warnings: ['w'] })).resolves.toEqual({
            accepted: true,
            dryRun: true,
            aps: ['AA-BB-CC-DD-EE-01', 'AA-BB-CC-DD-EE-02'],
            before: state,
            planned: { enable: true },
            warnings: ['w'],
        });
        const applied = await runApBatch({ ...input, dryRun: false, verify: { delayMs: 0 } });
        expect(applied).toMatchObject({
            writeAcknowledged: true,
            failures: [{ mac: 'AA-BB-CC-DD-EE-02', errorCode: -39413 }],
            verification: { status: 'mismatch', perAp: { 'AA-BB-CC-DD-EE-01': { status: 'verified' } } },
        });
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('reports every AP verified, an unacknowledged write and a route without readback', async () => {
        const ok = await runApBatch({
            label: 'x',
            macs: ['AA-BB-CC-DD-EE-01'],
            planned: {},
            dryRun: false,
            read: async () => ({ a: 1 }),
            requested: { a: 1 },
            write: async () => ({ configResultList: [] }),
        });
        expect(ok).toMatchObject({ verification: { status: 'verified', attempts: 1 } });
        const lost = await runApBatch({
            label: 'x',
            macs: ['AA-BB-CC-DD-EE-01'],
            planned: {},
            dryRun: false,
            read: async () => 'odd',
            requested: { a: 1 },
            write: () => Promise.reject(new Error('socket hang up')),
            verify: { attempts: 1 },
        });
        expect(lost).toMatchObject({ writeAcknowledged: false, verification: { status: 'unknown' } });
        const blind = await runApBatch({ label: 'x', macs: ['AA-BB-CC-DD-EE-01'], planned: {}, dryRun: false, write: async () => undefined });
        expect(blind).toMatchObject({ verification: { status: 'unverifiable', perAp: {} } });
        await expect(runApBatch({ label: 'x', macs: ['AA-BB-CC-DD-EE-01'], planned: {}, dryRun: true, write: vi.fn() })).resolves.not.toHaveProperty(
            'before'
        );
    });
});
