import { describe, expect, it, vi } from 'vitest';

import { registerListApMeshCandidateParentsTool } from '../../src/tools/listApMeshCandidateParents.js';
import { toolHarness } from '../helpers/toolHarness.js';

describe('tools/listApMeshCandidateParents', () => {
    it('lists the candidate parents', async () => {
        const fake = { listApMeshCandidateParents: vi.fn().mockResolvedValue([{ mac: 'AA-BB-CC-DD-EE-01' }]) };
        const harness = toolHarness(registerListApMeshCandidateParentsTool, fake);
        await expect(harness.invoke({ apMac: 'AA-BB-CC-DD-EE-FF' })).resolves.toEqual([{ mac: 'AA-BB-CC-DD-EE-01' }]);
        expect(fake.listApMeshCandidateParents).toHaveBeenCalledWith('AA-BB-CC-DD-EE-FF', undefined, undefined);
    });
});
