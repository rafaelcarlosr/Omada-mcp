import { describe, expect, it, vi } from 'vitest';

import { registerDeleteSwitchProfileTool } from '../../src/tools/deleteSwitchProfile.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/deleteSwitchProfile', () => {
    it('refuses built-in profiles and deletes custom ones', async () => {
        let rows: Record<string, unknown>[] = [
            { id: 'p1', type: 2, name: 'p' },
            { id: 'd', type: 1, name: 'Disable' },
        ];
        const fake = {
            listSwitchProfiles: vi.fn(() => ({ data: rows })),
            deleteSwitchProfile: vi.fn((id: string) => {
                rows = rows.filter((row) => row.id !== id);
            }),
        };
        const harness = toolHarness(registerDeleteSwitchProfileTool, fake);
        await expect(harness.invoke({ profileId: 'd', dryRun: false })).rejects.toThrow('built-in');
        await expect(harness.invoke({ profileId: 'p1' })).resolves.toMatchObject({ status: 'planned' });
        await expect(harness.invoke({ profileId: 'p1', dryRun: false })).resolves.toMatchObject({ status: 'verified' });
        expect(fake.deleteSwitchProfile).toHaveBeenCalledTimes(1);
    });
});
