/**
 * Resource Board uchun ruxsatlar (permissions).
 * localStorage da saqlangan resourcerequest permission dan olinadi.
 */
import { useState, useEffect, useMemo } from 'react';
import { getPermissionsFromStorage } from '@/shared/common/permissionApi';
import type { ResourceRequestPermission } from '../types';

export const useResourceBoardPermissions = () => {
  const [permissions, setPermissions] = useState<ResourceRequestPermission>({});

  useEffect(() => {
    const res = getPermissionsFromStorage();
    const list = res?.data || [];
    const item = list.find((p: { name?: string }) => p?.name === 'resourcerequest');
    setPermissions(item?.permission || {});
  }, []);

  const canMoveToPending = useMemo(
    () => Boolean(permissions.isMadeResources),
    [permissions.isMadeResources]
  );

  const canUpdateChildStatus = useMemo(
    () => Boolean(permissions.isUpdateChildStatus),
    [permissions.isUpdateChildStatus]
  );

  return { permissions, canMoveToPending, canUpdateChildStatus };
};
