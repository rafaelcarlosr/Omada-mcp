import { describe, expect, it } from 'vitest';

import { NOT_BRIDGE_NOTE } from '../../src/tools/apBridgeShared.js';

describe('tools/apBridgeShared', () => {
    it('names the controller answer for non-bridge APs', () => {
        expect(NOT_BRIDGE_NOTE).toContain('-1001');
    });
});
