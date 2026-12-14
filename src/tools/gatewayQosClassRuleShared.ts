import type { OmadaClient } from '../omadaClient/index.js';
import type { CustomHeaders } from '../types/index.js';
import type { ResourceSpec } from './resourceMutationShared.js';

export const CLASS_RULE_WARNING = 'Class rules steer matching gateway traffic into a QoS class; they take effect only where a gateway applies QoS.';

/** Gateway QoS class rules of a site; they have no name, so uniqueness is not checked. */
export function classRuleSpec(
    client: Pick<OmadaClient, 'getGatewayQosClassRules'>,
    siteId: string | undefined,
    h: CustomHeaders | undefined
): ResourceSpec {
    return { label: 'gateway QoS class rule', list: async () => await client.getGatewayQosClassRules(1, 1000, siteId, h), nameKey: null };
}
