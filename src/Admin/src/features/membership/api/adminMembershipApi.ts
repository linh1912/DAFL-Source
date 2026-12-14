import { apiJson } from '../../../../../Shared/utils/api';
import type { MembershipTier } from '../../../utils/adminTypes';

export const adminMembershipApi = {
  getConfig: () => apiJson<MembershipTier[]>('/api/admin/membership/config', { skipAuthHandler: true }),
  updateConfig: (tiers: MembershipTier[]) =>
    apiJson<MembershipTier[]>('/api/admin/membership/config', {
      method: 'PUT',
      skipAuthHandler: true,
      body: JSON.stringify({ tiers }),
    }),
  adjustPoints: (userId: string, points: number, reason: string) =>
    apiJson<string>(`/api/admin/membership/${userId}/adjust-points`, {
      method: 'POST',
      skipAuthHandler: true,
      body: JSON.stringify({ points, reason }),
    }),
};
