import { apiJson } from '../../../../../Shared/utils/api';
import { MembershipPointsSummary } from '../types/membership.types';

export function fetchMembershipPointsApi() {
  return apiJson<MembershipPointsSummary>('/api/membership/me');
}
