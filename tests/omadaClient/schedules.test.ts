import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { RequestHandler } from '../../src/omadaClient/request.js';
import { ScheduleOperations, upgradeSchedulePayloadSchema } from '../../src/omadaClient/schedules.js';
import type { SiteOperations } from '../../src/omadaClient/site.js';
import type { OmadaApiResponse } from '../../src/types/index.js';

describe('ScheduleOperations', () => {
    let scheduleOps: ScheduleOperations;
    let mockRequest: RequestHandler;
    let mockSite: SiteOperations;
    let mockBuildPath: (path: string) => string;

    beforeEach(() => {
        mockRequest = {
            get: vi.fn(),
            post: vi.fn(),
            put: vi.fn(),
            delete: vi.fn(),
            fetchPaginated: vi.fn(),
            ensureSuccess: vi.fn((response: OmadaApiResponse<unknown>) => {
                if (response.errorCode === 0) return response.result;
                throw new Error(response.msg ?? 'API Error');
            }),
        } as unknown as RequestHandler;
        mockSite = {
            resolveSiteId: vi.fn(async (siteId?: string) => siteId ?? 'default-site'),
        } as unknown as SiteOperations;
        mockBuildPath = vi.fn((path: string) => `/openapi/v1/test-omadac${path}`);
        scheduleOps = new ScheduleOperations(mockRequest, mockSite, mockBuildPath);
    });

    describe('upgrade schedule writes', () => {
        const once = { name: 'night', status: false, type: 0 as const, nextExecuteTime: 1893466800000, deviceMacs: ['AA-BB-CC-DD-EE-01'] };
        const weekly = {
            name: 'weekly',
            status: false,
            type: 1 as const,
            occurrenceTime: { timingType: 2 as const, dayOfWeek: 0, hour: 3, minute: 30 },
            deviceMacs: ['AA-BB-CC-DD-EE-01'],
        };

        it('posts, puts and deletes on the spec routes', async () => {
            const spec = JSON.parse(
                (await import('node:fs')).readFileSync(new URL('../../docs/openapi/04.2-site-network-setting-general.json', import.meta.url), 'utf8')
            ).paths as Record<string, Record<string, unknown>>;
            expect(spec['/openapi/v1/{omadacId}/sites/{siteId}/upgrade-schedules']?.post).toBeTruthy();
            expect(spec['/openapi/v1/{omadacId}/sites/{siteId}/upgrade-schedules/{id}']?.put).toBeTruthy();
            expect(spec['/openapi/v1/{omadacId}/sites/{siteId}/upgrade-schedules/{id}']?.delete).toBeTruthy();
            for (const method of ['post', 'put', 'delete'] as const) vi.mocked(mockRequest[method]).mockResolvedValue({ errorCode: 0 } as never);
            await scheduleOps.createUpgradeSchedule(once);
            await scheduleOps.updateUpgradeSchedule('u/1', weekly, 's1');
            await scheduleOps.deleteUpgradeSchedule('u1');
            expect(mockRequest.post).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/default-site/upgrade-schedules', once, undefined);
            expect(mockRequest.put).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/s1/upgrade-schedules/u%2F1', weekly, undefined);
            expect(mockRequest.delete).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/default-site/upgrade-schedules/u1', undefined);
        });

        it('checks the time fields against the schedule type', () => {
            const issues = (value: unknown): string[] => {
                const result = upgradeSchedulePayloadSchema.safeParse(value);
                return result.success ? [] : result.error.issues.map((issue) => issue.message);
            };
            expect(issues(once)).toEqual([]);
            expect(issues(weekly)).toEqual([]);
            expect(issues({ ...once, nextExecuteTime: undefined })).toContain('A one-time schedule (type 0) needs nextExecuteTime.');
            expect(issues({ ...once, nextExecuteTime: 1893466800 })).toContain('nextExecuteTime is epoch milliseconds, not seconds.');
            expect(issues({ ...once, occurrenceTime: weekly.occurrenceTime })).toContain(
                'occurrenceTime applies only to a repeating schedule (type 1).'
            );
            expect(issues({ ...weekly, occurrenceTime: undefined })).toContain('A repeating schedule (type 1) needs occurrenceTime.');
            expect(issues({ ...weekly, nextExecuteTime: 1893466800000 })).toContain('nextExecuteTime applies only to type 0.');
            expect(issues({ ...weekly, occurrenceTime: { timingType: 2, hour: 1, minute: 0 } })).toContain(
                'A weekly schedule (timingType 2) needs dayOfWeek.'
            );
            expect(issues({ ...weekly, occurrenceTime: { timingType: 1, dayOfWeek: 1, hour: 1, minute: 0 } })).toContain(
                'dayOfWeek applies only to timingType 2.'
            );
            expect(issues({ ...weekly, occurrenceTime: { timingType: 3, hour: 1, minute: 0 } })).toContain(
                'A monthly schedule (timingType 3) needs dayOfMonth.'
            );
            expect(issues({ ...weekly, occurrenceTime: { timingType: 1, dayOfMonth: 1, hour: 1, minute: 0 } })).toContain(
                'dayOfMonth applies only to timingType 3.'
            );
            expect(issues({ ...once, name: ' padded' }).length).toBe(1);
            expect(issues({ ...once, deviceMacs: [] }).length).toBe(1);
        });
    });

    describe('getUpgradeScheduleList', () => {
        it('should call correct endpoint with default siteId', async () => {
            const mockResponse = { errorCode: 0, result: { schedules: [] } };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            const result = await scheduleOps.getUpgradeScheduleList();
            expect(mockSite.resolveSiteId).toHaveBeenCalledWith(undefined);
            expect(mockRequest.get).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/default-site/upgrade-schedules', undefined, undefined);
            expect(result).toEqual({ schedules: [] });
        });

        it('should pass siteId', async () => {
            const mockResponse = { errorCode: 0, result: { schedules: [] } };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            await scheduleOps.getUpgradeScheduleList('site-123');
            expect(mockSite.resolveSiteId).toHaveBeenCalledWith('site-123');
            expect(mockRequest.get).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/site-123/upgrade-schedules', undefined, undefined);
        });

        it('should pass customHeaders', async () => {
            const mockResponse = { errorCode: 0, result: null };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            await scheduleOps.getUpgradeScheduleList(undefined, { 'X-Custom': 'value' });
            expect(mockRequest.get).toHaveBeenCalledWith(expect.any(String), undefined, { 'X-Custom': 'value' });
        });

        it('should throw on API error', async () => {
            const mockResponse = { errorCode: 1, msg: 'Not Found' };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            (mockRequest.ensureSuccess as ReturnType<typeof vi.fn>).mockImplementation(() => {
                throw new Error('Not Found');
            });
            await expect(scheduleOps.getUpgradeScheduleList()).rejects.toThrow('Not Found');
        });
    });

    describe('getRebootScheduleList', () => {
        it('should call correct endpoint with siteTemplateId', async () => {
            const mockResponse = { errorCode: 0, result: { schedules: [] } };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            const result = await scheduleOps.getRebootScheduleList('tmpl-1');
            expect(mockRequest.get).toHaveBeenCalledWith('/openapi/v1/test-omadac/sitetemplates/tmpl-1/reboot-schedules', undefined, undefined);
            expect(result).toEqual({ schedules: [] });
        });

        it('should pass customHeaders', async () => {
            const mockResponse = { errorCode: 0, result: null };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            await scheduleOps.getRebootScheduleList('tmpl-1', { 'X-Custom': 'value' });
            expect(mockRequest.get).toHaveBeenCalledWith(expect.any(String), undefined, { 'X-Custom': 'value' });
        });
    });

    describe('getPoeScheduleList', () => {
        it('should fetch every page with the default siteId', async () => {
            vi.mocked(mockRequest.fetchPaginated).mockResolvedValue([{ id: 's1' }]);
            const result = await scheduleOps.getPoeScheduleList();
            expect(mockSite.resolveSiteId).toHaveBeenCalledWith(undefined);
            expect(mockRequest.fetchPaginated).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/default-site/poe-schedules', {}, undefined);
            expect(result).toEqual([{ id: 's1' }]);
        });

        it('should pass siteId and customHeaders', async () => {
            vi.mocked(mockRequest.fetchPaginated).mockResolvedValue([]);
            await scheduleOps.getPoeScheduleList('site-123', { 'X-Custom': 'value' });
            expect(mockRequest.fetchPaginated).toHaveBeenCalledWith(
                '/openapi/v1/test-omadac/sites/site-123/poe-schedules',
                {},
                { 'X-Custom': 'value' }
            );
        });
    });

    describe('getPortScheduleList', () => {
        it('should fetch every page with the default siteId', async () => {
            vi.mocked(mockRequest.fetchPaginated).mockResolvedValue([{ id: 's1' }]);
            const result = await scheduleOps.getPortScheduleList();
            expect(mockSite.resolveSiteId).toHaveBeenCalledWith(undefined);
            expect(mockRequest.fetchPaginated).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/default-site/port-schedules', {}, undefined);
            expect(result).toEqual([{ id: 's1' }]);
        });

        it('should pass siteId and customHeaders', async () => {
            vi.mocked(mockRequest.fetchPaginated).mockResolvedValue([]);
            await scheduleOps.getPortScheduleList('site-123', { 'X-Custom': 'value' });
            expect(mockRequest.fetchPaginated).toHaveBeenCalledWith(
                '/openapi/v1/test-omadac/sites/site-123/port-schedules',
                {},
                { 'X-Custom': 'value' }
            );
        });
    });

    describe('getPortSchedulePorts', () => {
        it('should call correct endpoint with default siteId', async () => {
            const mockResponse = { errorCode: 0, result: { ports: [] } };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            const result = await scheduleOps.getPortSchedulePorts();
            expect(mockSite.resolveSiteId).toHaveBeenCalledWith(undefined);
            expect(mockRequest.get).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/default-site/port-status-ports', undefined, undefined);
            expect(result).toEqual({ ports: [] });
        });

        it('should pass siteId', async () => {
            const mockResponse = { errorCode: 0, result: { ports: [] } };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            await scheduleOps.getPortSchedulePorts('site-123');
            expect(mockSite.resolveSiteId).toHaveBeenCalledWith('site-123');
            expect(mockRequest.get).toHaveBeenCalledWith('/openapi/v1/test-omadac/sites/site-123/port-status-ports', undefined, undefined);
        });

        it('should pass customHeaders', async () => {
            const mockResponse = { errorCode: 0, result: null };
            vi.mocked(mockRequest.get).mockResolvedValue(mockResponse);
            await scheduleOps.getPortSchedulePorts(undefined, { 'X-Custom': 'value' });
            expect(mockRequest.get).toHaveBeenCalledWith(expect.any(String), undefined, { 'X-Custom': 'value' });
        });
    });
});
