/**
 * Resource Board uchun ruxsatlar (permissions).
 * localStorage da saqlangan resourcerequest permission dan olinadi (user o'zgaganda yangilanadi).
 */
import { useMemo } from 'react';
import { useStoredPermissions } from '@/shared/common/usePermissions';
import type { ResourceRequestPermission } from '../types';

export const useResourceBoardPermissions = () => {
  const storedPermissions = useStoredPermissions();
  const permissions: ResourceRequestPermission = useMemo(() => {
    const item = storedPermissions.find((p) => p?.name === 'resourcerequest');
    return (item?.permission as ResourceRequestPermission) || {};
  }, [storedPermissions]);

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
