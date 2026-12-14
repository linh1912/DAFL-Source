import { useCallback, useMemo } from 'react';
import {
  canAccessModule,
  firstAllowedTabOf,
  TAB_MODULE,
  type Tab,
} from '../guards/adminPermissionGuard';
import type { AdminProfile } from '../utils/adminTypes';

export function useAdminPermissions(profile: AdminProfile | null) {
  const can = useCallback(
    (moduleKey: string, action: string = 'view'): boolean => canAccessModule(profile, moduleKey, action),
    [profile],
  );

  const canTab = useCallback(
    (t: Tab, action: string = 'view') => can(TAB_MODULE[t], action),
    [can],
  );

  const firstAllowedTab = useMemo<Tab | null>(() => firstAllowedTabOf(profile), [profile]);

  return { can, canTab, firstAllowedTab };
}
